import * as Y from 'yjs'
import type { bodyApi } from '@entities/memo/body/body.api'
import type { databaseApi } from '@entities/memo/database/database.api'
import type { FileApi } from '@entities/memo/file/file.api'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'
import { readFileInfo } from '@entities/memo/file/read-file-info'
import type {
    ImportFile,
    ImportLeft,
    ImportPage,
    ImportPlan,
    ImportProgress,
    ImportStep,
    ImportTable,
    ImportText,
} from '@entities/memo/transfer/import.type'
import { placeFileBlocks } from '@entities/memo/transfer/place-file-blocks'
import { FILE_ADDRESS } from '@entities/memo/transfer/write-markdown'
import type { NewImportedPage, TransferApi } from '@entities/memo/transfer/transfer.api'
import { isRefusal, tryPatiently } from '@entities/memo/transfer/try-patiently'
import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { createTaskQueue } from '@shared/lib/create-task-queue'
import { ZipError } from '@shared/lib/zip/read-zip'

export type ImportApi = Pick<TransferApi, 'importPages' | 'readSourceId' | 'writeMarkdown'> &
    Pick<typeof bodyApi, 'read' | 'add'> & {
        addCsv: (sourceId: string, piece: { id: string; csv: string }) => ReturnType<typeof databaseApi.addCsv>
    } & {
        sendFile: FileApi['send']
    }

export type ImportNews = { progress: ImportProgress; /** The file that is on its way, because a large one takes long. */ fileName: string | null }

type ImportOptions = {
    plan: ImportPlan
    progress: ImportProgress
    api: ImportApi
    signal: AbortSignal
    delaysMs?: readonly number[]
    /** Runs after every step, when the progress can be kept, and in between for what is on the screen. */
    onNews: (news: ImportNews) => void
}

const SENDING_LIMIT = 3
const TEXT_MAX_BYTES = BYTES_PER_MEGABYTE
/** The hub takes 8 MiB. Quotation marks and line breaks make the request longer than the texts. */
const REQUEST_MAX_BYTES = 5 * BYTES_PER_MEGABYTE

const BLOCK_GAP = /\n[ \t]*\n/
const LONE_PICTURE = /^(?:[>*+-] |\d+\. |\s)*!\[[^\n]*\]\([^()\s]*\)\s*$/

const measure = (text: string) => new TextEncoder().encode(text).length

/** Sends a plan to the hub, one request after the other. When it throws, it can go on later with the progress that it told of last. */
export const runImport = async ({ plan, progress: before, api, signal, delaysMs, onNews }: ImportOptions): Promise<ImportProgress> => {
    const state = {
        progress: { ...before, left: before.doneSteps === 0 ? [...plan.left] : [...before.left] },
        lostPageIds: new Set<string>(),
        infos: new Map<string, MemoFileInfo>(),
    }
    const usedFileIds = new Set(before.usedFileIds)
    const lostFileIds = new Set(before.lostFileIds)
    const parentOf = new Map(
        plan.steps.flatMap((step) => (step.type === 'pages' ? step.pages.map(({ id, parentId }) => [id, parentId] as const) : [])),
    )
    const upload = createTaskQueue(SENDING_LIMIT)
    const send = <Result>(task: () => Promise<Result>) => tryPatiently(task, { signal, delaysMs })

    const tell = (fileName: string | null = null) => onNews({ progress: state.progress, fileName })

    const leave = (left: ImportLeft) => {
        state.progress = { ...state.progress, left: [...state.progress.left, left] }
    }

    const count = (added: number, importedCount: number) => {
        const { progress } = state
        state.progress = { ...progress, doneCount: progress.doneCount + added, importedCount: progress.importedCount + importedCount }
        tell()
    }

    const sendFile = async ({ id, name, path, type, read }: ImportFile) => {
        try {
            const file = new File([await read()], name, { type })
            const info = await readFileInfo(file)
            tell(name)
            await send(() => api.sendFile({ id, blob: file, info, onProgress: () => {} }))
            state.infos.set(id, info)
            usedFileIds.add(id)
        } catch (error) {
            if (!isRefusal(error) && !(error instanceof ZipError)) throw error
            lostFileIds.add(id)
            leave({ name: path, reason: error instanceof ZipError ? 'unreadable' : 'file-refused' })
        }
    }

    const readText = async (page: ImportPage): Promise<ImportText | null> => {
        if (page.read === null) return null
        try {
            const text = await page.read(lostFileIds)
            const files = text.fileIds.flatMap((id) => plan.files.get(id) ?? []).filter(({ id }) => !state.infos.has(id))
            await Promise.all(files.map((file) => upload(() => sendFile(file))))
            const complete = files.some(({ id }) => lostFileIds.has(id)) ? await page.read(lostFileIds) : text
            if (measure(complete.markdown) <= TEXT_MAX_BYTES) return complete
            leave({ name: page.path, reason: 'too-long' })
            return { ...complete, markdown: '', fileIds: [] }
        } catch (error) {
            if (!(error instanceof ZipError || error instanceof TypeError || error instanceof RangeError)) throw error
            leave({ name: page.path, reason: 'unreadable' })
            return null
        }
    }

    /** Markdown only has a sign for a picture that stands alone. The other files get a block of their own once the page is there. */
    const placeFiles = async (pageId: string, { fileIds, markdown }: ImportText) => {
        const isInText = markdown.split(BLOCK_GAP).some((block) => block.includes(FILE_ADDRESS) && !LONE_PICTURE.test(block))
        const infos = new Map([...state.infos].filter(([id]) => fileIds.includes(id)))
        if (!isInText || infos.size === 0) return
        const { update } = await send(() => api.read(pageId, null))
        const document = new Y.Doc()
        Y.applyUpdate(document, update)
        const known = Y.encodeStateVector(document)
        placeFileBlocks(document, infos)
        const added = Y.encodeStateAsUpdate(document, known)
        document.destroy()
        await send(() => api.add(pageId, added))
    }

    /** What lies in something that the hub did not take goes to the next place above it. */
    const findParentId = (parentId: string | null): string | null =>
        parentId !== null && state.lostPageIds.has(parentId) ? findParentId(parentOf.get(parentId) ?? null) : parentId

    const importPages = async (pages: readonly { page: ImportPage; body: NewImportedPage }[]): Promise<void> => {
        const [first] = pages
        if (first === undefined) return
        try {
            const results = await send(() => api.importPages(pages.map(({ body }) => ({ ...body, parentId: findParentId(body.parentId) }))))
            const refusedIds = results.filter(({ status }) => status === 'rejected').map(({ id }) => id)
            pages
                .filter(({ body }) => refusedIds.includes(body.id))
                .forEach(({ page }) => {
                    state.lostPageIds.add(page.id)
                    leave({ name: page.path || page.title, reason: 'refused' })
                })
        } catch (error) {
            if (!isRefusal(error)) throw error
            if (pages.length === 1) {
                state.lostPageIds.add(first.page.id)
                leave({ name: first.page.path || first.page.title, reason: 'refused' })
                return
            }
            const half = Math.ceil(pages.length / 2)
            await importPages(pages.slice(0, half))
            await importPages(pages.slice(half))
        }
    }

    const runPages = async (pages: readonly ImportPage[]) => {
        const texts = new Map<string, ImportText>()
        const batch: { items: { page: ImportPage; body: NewImportedPage }[]; bytes: number } = { items: [], bytes: 0 }
        const flush = async () => {
            const { items } = batch
            batch.items = []
            batch.bytes = 0
            await importPages(items)
            for (const { page } of items) {
                const text = texts.get(page.id)
                if (text !== undefined && !state.lostPageIds.has(page.id)) await placeFiles(page.id, text)
            }
            count(items.length, items.filter(({ page }) => !state.lostPageIds.has(page.id)).length)
        }

        for (const page of pages) {
            const text = await readText(page)
            if (text !== null) texts.set(page.id, text)
            const bytes = measure(text?.markdown ?? '')
            if (batch.items.length > 0 && batch.bytes + bytes > REQUEST_MAX_BYTES) await flush()
            const { id, parentId, kind, title } = page
            const body: NewImportedPage = {
                id,
                parentId,
                kind,
                title: text?.title ?? title,
                ...(text === null || text.markdown === '' ? {} : { markdown: text.markdown }),
                ...(text?.createdAt ? { createdAt: text.createdAt } : {}),
                ...(text?.updatedAt ? { updatedAt: text.updatedAt } : {}),
            }
            batch.items.push({ page, body })
            batch.bytes += bytes
        }
        await flush()
    }

    const writeRow = async (row: ImportPage) => {
        const text = await readText(row)
        if (text === null || text.markdown === '') return
        try {
            await send(() => api.writeMarkdown(row.id, text.markdown))
            await placeFiles(row.id, text)
        } catch (error) {
            if (!isRefusal(error)) throw error
            leave({ name: row.path, reason: 'refused' })
        }
    }

    const runTable = async ({ databaseId, path, pieces, rows }: ImportTable) => {
        if (state.lostPageIds.has(databaseId)) return
        const table = { lostCount: 0, isMatching: true }
        try {
            const sourceId = await send(() => api.readSourceId(databaseId))
            if (sourceId === null) throw new TypeError('a database came without a source')
            for (const { id, csv, count: expectedCount } of pieces) {
                const { rowCount, lostCount } = await send(() => api.addCsv(sourceId, { id, csv }))
                table.lostCount += lostCount
                table.isMatching &&= rowCount === expectedCount
                count(expectedCount, rowCount)
            }
        } catch (error) {
            if (!isRefusal(error)) throw error
            leave({ name: path, reason: 'refused' })
            return
        }
        if (table.lostCount > 0) leave({ name: path, reason: 'cells-lost', count: table.lostCount })
        if (!table.isMatching && rows.length > 0) {
            leave({ name: path, reason: 'rows-unmatched', count: rows.length })
            return
        }
        for (const row of rows) await writeRow(row)
    }

    const runStep = (step: ImportStep) => (step.type === 'pages' ? runPages(step.pages) : runTable(step.table))

    for (const step of plan.steps.slice(before.doneSteps)) {
        const { doneCount, importedCount, left } = state.progress
        try {
            await runStep(step)
        } catch (error) {
            state.progress = { ...state.progress, doneCount, importedCount, left }
            throw error
        }
        state.progress = {
            ...state.progress,
            doneSteps: state.progress.doneSteps + 1,
            usedFileIds: [...usedFileIds],
            lostFileIds: [...lostFileIds],
        }
        tell()
    }

    const unused = [...plan.files.values()].filter(({ id }) => !usedFileIds.has(id) && !lostFileIds.has(id))
    return {
        ...state.progress,
        left: [...state.progress.left, ...unused.map(({ path }): ImportLeft => ({ name: path, reason: 'unused-file' }))],
    }
}
