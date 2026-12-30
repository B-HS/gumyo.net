import type { databaseApi } from '@entities/memo/database/database.api'
import type { FileApi } from '@entities/memo/file/file.api'
import type { ExportJob, ExportLeft, ExportResult } from '@entities/memo/transfer/export.type'
import { getFolderPath } from '@entities/memo/transfer/archive-path'
import { createPathGiver } from '@entities/memo/transfer/plan-export'
import { moveMarkdown } from '@entities/memo/transfer/read-markdown'
import type { TransferApi } from '@entities/memo/transfer/transfer.api'
import { isRefusal, tryPatiently } from '@entities/memo/transfer/try-patiently'
import { writeHtmlPage } from '@entities/memo/transfer/write-html'
import { escapeMarkdown } from '@entities/memo/transfer/write-markdown'
import { ApiError } from '@shared/api/api-error'
import { createTaskQueue } from '@shared/lib/create-task-queue'
import { createZipWriter } from '@shared/lib/zip/write-zip'
import { FILE_PATH, PAGE_PATH } from '@shared/memo/constants/site'

export type ExportApi = Pick<TransferApi, 'exportPages'> &
    Pick<typeof databaseApi, 'readCsv'> & { readFile: FileApi['read']; readContent: FileApi['readContent'] }

type ExportOptions = { api: ExportApi; signal: AbortSignal; delaysMs?: readonly number[]; onProgress: (doneCount: number) => void }

const PAGES_AT_ONCE = 50
const READING_LIMIT = 4
const FILE_FOLDER = 'files'
const EXTENSION = { markdown: '.md', html: '.html' } as const

/** The way from one place in the archive to another, as an address. */
const createRelativeAddress = (fromPath: string, toPath: string) => {
    const from = getFolderPath(fromPath).split('/').filter(Boolean)
    const to = toPath.split('/')
    const firstOther = to.findIndex((part, index) => part !== from[index])
    const shared = Math.min(firstOther === -1 ? to.length - 1 : firstOther, from.length)
    return [...from.slice(shared).map(() => '..'), ...to.slice(shared).map(encodeURIComponent)].join('/')
}

/** Reads the memos from the hub and puts them with their files into an archive, in which the links lead from one to the other. */
export const runExport = async (job: ExportJob, { api, signal, delaysMs, onProgress }: ExportOptions): Promise<ExportResult> => {
    const { format, items, tables, opened, origin, language } = job
    const zip = createZipWriter()
    const left: ExportLeft[] = []
    const extension = EXTENSION[format]
    const giveFilePath = createPathGiver([...items, ...tables].flatMap(({ path }) => [`${path}${extension}`, `${path}.csv`]))
    const itemOf = new Map(items.map((item) => [item.id, item]))
    const openedOf = new Map(opened.map((memo) => [memo.id, memo]))
    const filePaths = new Map<string, Promise<string | null>>()
    const read = createTaskQueue(READING_LIMIT)
    const done = { count: 0, memoCount: 0 }
    const send = <Result>(task: () => Promise<Result>) => tryPatiently(task, { signal, delaysMs })
    const count = () => {
        done.count += 1
        onProgress(done.count)
    }

    const addFile = async (name: string, content: Blob, createdAt: string | null) => {
        const [, stem = name, end = ''] = /^(.*?)(\.[^.]{1,16})?$/.exec(name) ?? []
        const path = giveFilePath(FILE_FOLDER, stem, end)
        await zip.add(path, content, createdAt === null ? new Date() : new Date(createdAt))
        return path
    }

    const fetchFile = async (id: string) => {
        const info = await send(() => api.readFile(id))
        const { url } = info
        try {
            if (url === null) throw new ApiError('NOT_FOUND')
            const content = await send(() => api.readContent(url))
            return await addFile(info.name, content, info.createdAt)
        } catch (error) {
            signal.throwIfAborted()
            if (!(error instanceof ApiError || error instanceof TypeError)) throw error
            left.push({ name: info.name, reason: 'missing-file' })
            return null
        }
    }

    const getFilePath = (id: string) => {
        const known = filePaths.get(id)
        if (known !== undefined) return known
        const path = read(async () => {
            try {
                return await fetchFile(id)
            } catch (error) {
                if (!isRefusal(error)) throw error
                left.push({ name: id, reason: 'missing-file' })
                return null
            }
        })
        filePaths.set(id, path)
        return path
    }

    const addMemo = async (id: string, text: string, fileIds: readonly string[]) => {
        const item = itemOf.get(id)
        if (item === undefined) return
        const paths = new Map(await Promise.all(fileIds.map(async (fileId) => [fileId, await getFilePath(fileId)] as const)))
        const resolve = (address: string) => {
            if (address.startsWith(FILE_PATH)) {
                const path = paths.get(address.slice(FILE_PATH.length)) ?? null
                return path === null ? `${origin}${address}` : createRelativeAddress(item.path, path)
            }
            if (!address.startsWith(PAGE_PATH)) return address
            const [pageId = ''] = address.slice(PAGE_PATH.length).split('#')
            const target = itemOf.get(pageId)
            return target === undefined ? `${origin}${address}` : createRelativeAddress(item.path, `${target.path}${extension}`)
        }
        const markdown = moveMarkdown(text, { resolve, isPicture: () => true })
        const content = format === 'html' ? writeHtmlPage(item.title, markdown, language) : `# ${escapeMarkdown(item.title)}\n\n${markdown}`
        await zip.add(`${item.path}${extension}`, content, new Date(item.updatedAt))
        done.memoCount += 1
    }

    const readPages = async (ids: readonly string[]): Promise<void> => {
        if (ids.length === 0) return
        const { items: read, remainingIds, missingIds } = await send(() => api.exportPages(ids.slice(0, PAGES_AT_ONCE)))
        missingIds.forEach((id) => left.push({ name: itemOf.get(id)?.title ?? id, reason: 'gone' }))
        missingIds.forEach(count)
        for (const { page, markdown, fileIds } of read) {
            const memo = openedOf.get(page.id)
            if (memo !== undefined) {
                memo.files.forEach(({ id, name, content }) => filePaths.set(id, addFile(name, content, page.updatedAt)))
                await addMemo(
                    page.id,
                    memo.markdown,
                    memo.files.map(({ id }) => id),
                )
            } else if (page.encryption === null) await addMemo(page.id, markdown ?? '', fileIds)
            else left.push({ name: itemOf.get(page.id)?.title ?? page.title, reason: 'locked' })
            count()
        }
        await readPages([...remainingIds, ...ids.slice(PAGES_AT_ONCE)])
    }

    for (const { sourceId, path } of tables) {
        try {
            await zip.add(`${path}.csv`, await send(() => api.readCsv(sourceId, '')), new Date())
            done.memoCount += 1
        } catch (error) {
            if (!isRefusal(error)) throw error
            left.push({ name: path, reason: 'refused' })
        }
        count()
    }
    await readPages(items.map(({ id }) => id))
    return { archive: zip.finish(), left, count: done.memoCount }
}
