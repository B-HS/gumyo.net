import { type CsvTable, createCsvPieces, decodeCsv, readCsvCells, readCsvTable } from '@entities/memo/database/csv-parts'
import {
    dropExtension,
    getExtension,
    getFileName,
    getFolderPath,
    hasGivenName,
    isWebAddress,
    joinPath,
    readName,
    readNotionId,
} from '@entities/memo/transfer/archive-path'
import type { BodyNode } from '@entities/memo/transfer/body-node'
import { createImportId, createRowId } from '@entities/memo/transfer/create-import-id'
import type {
    ImportFile,
    ImportJob,
    ImportLeft,
    ImportPage,
    ImportPlan,
    ImportStep,
    ImportTable,
    ImportText,
} from '@entities/memo/transfer/import.type'
import { matchRows, readRowText } from '@entities/memo/transfer/match-rows'
import { type ArchiveFile, openArchive } from '@entities/memo/transfer/open-archive'
import { getContentType, isPictureType } from '@entities/memo/transfer/content-type'
import { openDocx } from '@entities/memo/transfer/open-docx'
import { readDocx } from '@entities/memo/transfer/read-docx'
import { type EnexNote, hashEnexFile, readEnex } from '@entities/memo/transfer/read-enex'
import { findElement, hasHtmlClass, parseHtml, readHtml, readHtmlText } from '@entities/memo/transfer/read-html'
import { readPdf } from '@entities/memo/transfer/read-pdf'
import { addTags, moveMarkdown, readMarkdownFacts, writePlainText } from '@entities/memo/transfer/read-markdown'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'
import { FILE_PATH, PAGE_PATH } from '@shared/memo/constants/site'

const PAGES_AT_ONCE = 50
const TITLE_MAX_LENGTH = 1000
const KIND_OF = new Map([
    ['md', 'markdown'],
    ['markdown', 'markdown'],
    ['txt', 'text'],
    ['html', 'html'],
    ['htm', 'html'],
    ['enex', 'enex'],
    ['csv', 'table'],
    ['docx', 'docx'],
    ['pdf', 'pdf'],
])
const PAGE_KINDS: readonly string[] = ['markdown', 'text', 'html', 'docx', 'pdf']
/** Beside texts in an archive, these belong to the texts. */
const DOCUMENT_KINDS: readonly string[] = ['docx', 'pdf']
const TEXT_MAX_LENGTH = 300_000
/** Notion writes a table twice: as a view shows it, and with all rows. */
const ALL_ROWS = /_all\.csv$/i
/** Behind the title of another page, Notion writes where its file is. */
const FILE_IN_CELL = / \([^()]*[0-9a-f]{32}[^()]*\.md\)/g
const HTML_ONLY_NOTION = 'page-body'

type Entry = ArchiveFile & { kind: string }

const getKind = (path: string) => KIND_OF.get(getExtension(path)) ?? 'file'

const cutTitle = (title: string) => [...title.replace(/\s+/g, ' ').trim()].slice(0, TITLE_MAX_LENGTH).join('')

const getDepth = (path: string) => path.split('/').length

const listFoldersOf = (path: string): readonly string[] => {
    const folder = getFolderPath(path)
    return folder === '' ? [] : [...listFoldersOf(folder), folder]
}

const readText = async (file: ArchiveFile) => decodeCsv(await (await file.read()).arrayBuffer())

/** Archives often have one folder around everything. */
const dropSharedFolder = (entries: readonly Entry[]): { name: string | null; entries: readonly Entry[] } => {
    const [first] = entries
    const name = first?.path.includes('/') ? first.path.split('/')[0] : undefined
    if (name === undefined || !entries.every(({ path }) => path.startsWith(`${name}/`))) return { name: null, entries }
    return { name, entries: entries.map((entry) => ({ ...entry, path: entry.path.slice(name.length + 1) })) }
}

const getArchiveName = (files: readonly File[], folderName: string | null, fallback: string) => {
    const [file] = files
    const names = [
        folderName === null ? '' : readName(folderName),
        files.length === 1 && file !== undefined ? readName(dropExtension(file.name)) : '',
    ]
    return names.find((name) => name !== '' && hasGivenName(name)) ?? fallback
}

const chunk = <Item>(items: readonly Item[], size: number) =>
    Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size))

/** Lines without a word do not become rows. */
const dropEmptyLines = (table: CsvTable): CsvTable => ({
    ...table,
    lines: table.lines.filter((line) => readCsvCells(line, table.separator).some((cell) => cell.trim() !== '')),
})

/** Decides what becomes of the files that somebody has chosen, without sending anything. */
export const planImport = async ({ files: chosen, seed, parentId, memoParentId, name }: Omit<ImportJob, 'progress'>): Promise<ImportPlan> => {
    const archive = await openArchive(chosen)
    const opened = archive.files.map((file) => ({ ...file, kind: getKind(file.path) }))
    const hasPackedTexts = opened.some(({ isPacked, kind }) => isPacked && kind !== 'file' && !DOCUMENT_KINDS.includes(kind))
    const shared = dropSharedFolder(
        opened.map((entry) => (hasPackedTexts && entry.isPacked && DOCUMENT_KINDS.includes(entry.kind) ? { ...entry, kind: 'file' } : entry)),
    )
    const twice = new Set(shared.entries.filter(({ path }) => ALL_ROWS.test(path)).map(({ path }) => path.replace(ALL_ROWS, '.csv')))
    const entries = shared.entries.filter(({ path }) => !twice.has(path))
    const left: ImportLeft[] = [...archive.left]

    const files = new Map<string, ImportFile>()
    /** The address of everything in the archive that has a place in the app. */
    const addresses = new Map<string, string>()
    const notionAddresses = new Map<string, string>()
    const ids = { create: (key: string) => createImportId(seed, key) }

    const addFile = (key: string, file: Omit<ImportFile, 'id'>) => {
        const id = ids.create(key)
        files.set(id, { id, ...file })
        return `${FILE_PATH}${id}`
    }

    const place = (path: string, address: string) => {
        addresses.set(path, address)
        const notionId = readNotionId(path)
        if (notionId !== null) notionAddresses.set(notionId, address)
    }

    const isPicture = (address: string) => isWebAddress(address) || isPictureType(files.get(address.slice(FILE_PATH.length))?.type ?? '')

    /** Moves the links in the file at `path`, and notes which files its text needs. */
    const createMover = (path: string, lostFileIds: ReadonlySet<string>) => {
        const fileIds = new Set<string>()
        const resolve = (address: string) => {
            const isOutside = isWebAddress(address)
            const notionId = isOutside && address.includes('notion') ? readNotionId(address.replace(/[?#].*$/, '')) : null
            const moved = isOutside ? notionAddresses.get(notionId ?? '') : addresses.get(joinPath(getFolderPath(path), address))
            if (moved === undefined) return isOutside && /^(?:https?|mailto|tel):/i.test(address) ? address : null
            if (!moved.startsWith(FILE_PATH)) return moved
            const fileId = moved.slice(FILE_PATH.length)
            if (lostFileIds.has(fileId)) return null
            fileIds.add(fileId)
            return moved
        }
        return { resolve, listFileIds: () => [...fileIds] }
    }

    const createText = (
        entry: Pick<Entry, 'path' | 'modifiedAt'>,
        mover: ReturnType<typeof createMover>,
        text: { title: string | null; markdown: string; createdAt?: string | null; updatedAt?: string | null },
    ): ImportText => {
        const changedAt = readNotionId(entry.path) === null ? (entry.modifiedAt?.toISOString() ?? null) : null
        return {
            title: cutTitle(text.title ?? readName(dropExtension(entry.path))),
            markdown: text.markdown,
            fileIds: mover.listFileIds(),
            createdAt: text.createdAt ?? changedAt,
            updatedAt: text.updatedAt ?? changedAt,
        }
    }

    const readMarkdownPage = (entry: Entry, file: string, lost: ReadonlySet<string>) => {
        const mover = createMover(entry.path, lost)
        const { title, tags, createdAt, updatedAt, body } = readMarkdownFacts(file)
        const markdown = addTags(moveMarkdown(body, { resolve: mover.resolve, isPicture }), tags)
        return createText(entry, mover, { title, markdown, createdAt, updatedAt })
    }

    const readHtmlPage = (entry: Entry, file: string, lost: ReadonlySet<string>) => {
        const mover = createMover(entry.path, lost)
        const root = parseHtml(file)
        const heading = findElement(root, (element) => element.tagName === 'title') ?? findElement(root, ({ tagName }) => tagName === 'h1')
        const title = heading === null ? '' : readHtmlText(heading)
        const body = findElement(root, (element) => hasHtmlClass(element, HTML_ONLY_NOTION))
        const nodes = readHtml(body ?? root, { resolve: mover.resolve })
        const [first, ...rest] = nodes
        const isTitleTwice =
            first?.type === 'heading' && writeMarkdown(first.content ?? []).trim() === writeMarkdown([{ type: 'text', text: title }]).trim()
        return createText(entry, mover, { title: title || null, markdown: writeMarkdown(isTitleTwice ? rest : nodes) })
    }

    const readDocxPage = async (entry: Entry, lost: ReadonlySet<string>) => {
        const { parts, folderPath, pictures } = await openDocx(await entry.read())
        const fileIds = new Set<string>()
        const getPicture = (target: string) => {
            const path = target.startsWith('/') ? target.slice(1) : joinPath(folderPath, target)
            const read = pictures.get(path)
            const type = getContentType(path)
            const id = ids.create(`${entry.path}#${path}`)
            if (read === undefined || !isPictureType(type) || lost.has(id)) return null
            files.set(id, { id, name: getFileName(path), path: `${entry.path}/${getFileName(path)}`, type, read })
            fileIds.add(id)
            return `${FILE_PATH}${id}`
        }
        const { title, nodes, createdAt, updatedAt } = readDocx(parts, { getPicture })
        const text = createText(entry, createMover(entry.path, lost), { title, markdown: writeMarkdown(nodes), createdAt, updatedAt })
        return { ...text, fileIds: [...fileIds] }
    }

    /** The file itself comes along, because its text is only a guess and a scanned one has none. */
    const readPdfPage = async (entry: Entry, lost: ReadonlySet<string>) => {
        const fileId = ids.create(`${entry.path}#file`)
        const name = getFileName(entry.path)
        const file: BodyNode = {
            type: 'paragraph',
            content: [{ type: 'text', text: name, marks: [{ type: 'link', href: `${FILE_PATH}${fileId}` }] }],
        }
        files.set(fileId, { id: fileId, name, path: entry.path, type: getContentType(entry.path), read: entry.read })
        const nodes = await entry
            .read()
            .then(readPdf)
            .catch(() => [])
        const isLost = lost.has(fileId)
        const whole = writeMarkdown(isLost ? nodes : [file, ...nodes])
        const markdown = whole.length > TEXT_MAX_LENGTH && !isLost ? writeMarkdown([file]) : whole
        return { ...createText(entry, createMover(entry.path, lost), { title: null, markdown }), fileIds: isLost ? [] : [fileId] }
    }

    const readPage = (entry: Entry) => async (lost: ReadonlySet<string>) => {
        if (entry.kind === 'docx') return readDocxPage(entry, lost)
        if (entry.kind === 'pdf') return readPdfPage(entry, lost)
        const file = await readText(entry)
        if (file === null) throw new TypeError('the file is no text')
        if (entry.kind === 'html') return readHtmlPage(entry, file, lost)
        if (entry.kind === 'markdown') return readMarkdownPage(entry, file, lost)
        return createText(entry, createMover(entry.path, lost), { title: null, markdown: writePlainText(file) })
    }

    const readNote = (entry: Entry, path: string, note: EnexNote) => async (lost: ReadonlySet<string>) => {
        const blocks = new Map<string, { node: BodyNode; fileId: string }>()
        for (const [index, { name: fileName, type, read }] of note.files.entries()) {
            const fileId = ids.create(`${path}#${index}`)
            if (lost.has(fileId)) continue
            const address = `${FILE_PATH}${fileId}`
            const link: BodyNode = { type: 'paragraph', content: [{ type: 'text', text: fileName, marks: [{ type: 'link', href: address }] }] }
            blocks.set(await hashEnexFile(read()), { fileId, node: isPictureType(type) ? { type: 'image', attrs: { url: address } } : link })
        }
        const usedIds = new Set<string>()
        const getMedia = (hash: string) => {
            const block = blocks.get(hash.toLowerCase())
            if (block !== undefined) usedIds.add(block.fileId)
            return block?.node ?? null
        }
        const mover = createMover(entry.path, lost)
        const markdown = addTags(writeMarkdown(readHtml(parseHtml(note.html), { resolve: mover.resolve, getMedia })), note.tags)
        const text = createText(entry, mover, { title: note.title, markdown, createdAt: note.createdAt, updatedAt: note.updatedAt ?? note.createdAt })
        return { ...text, fileIds: [...usedIds] }
    }

    const written = entries.filter(({ kind }) => PAGE_KINDS.includes(kind))
    const tables = entries.filter(({ kind }) => kind === 'table')
    const notebooks = entries.filter(({ kind }) => kind === 'enex')
    entries
        .filter(({ kind }) => kind === 'file')
        .forEach(({ path, read }) => {
            const type = getContentType(path)
            place(path, addFile(path, { name: getFileName(path), path, type, read }))
        })

    const isSingle = written.length === 1 && tables.length === 0 && notebooks.length === 0
    const folderId = isSingle ? null : ids.create('/')
    /** What a folder of the archive belongs to: a page or a table of the same name, or a folder in the app. */
    const owners = new Map<string, string>()
    const pages: ImportPage[] = []
    const plannedTables: { depth: number; table: ImportTable }[] = []

    const getParentId = (path: string) => (getFolderPath(path) === '' ? undefined : owners.get(getFolderPath(path))) ?? folderId ?? memoParentId

    const createPage = (path: string, page: Pick<ImportPage, 'kind' | 'title' | 'read'>, key = path): ImportPage => ({
        id: ids.create(key),
        parentId: getParentId(path),
        path,
        ...page,
    })

    const getTableName = (path: string) => dropExtension(path.replace(ALL_ROWS, '.csv'))

    written.forEach(({ path }) => {
        const id = ids.create(path)
        owners.set(dropExtension(path), id)
        place(path, `${PAGE_PATH}${id}`)
    })
    tables.forEach(({ path }) => {
        const id = ids.create(path)
        if (!owners.has(getTableName(path))) owners.set(getTableName(path), id)
        place(path, `${PAGE_PATH}${id}`)
        addresses.set(`${getTableName(path)}.csv`, `${PAGE_PATH}${id}`)
    })
    if (!isSingle)
        [...new Set([...written, ...tables, ...notebooks].flatMap(({ path }) => listFoldersOf(path)))]
            .filter((path) => !owners.has(path))
            .toSorted((left, right) => getDepth(left) - getDepth(right) || left.localeCompare(right))
            .forEach((path) => {
                owners.set(path, ids.create(`${path}/`))
                pages.push(createPage(path, { kind: 'folder', title: cutTitle(readName(path)), read: null }, `${path}/`))
            })

    /** Pages that are the text of a row. */
    const rowPaths = new Set<string>()

    const planTable = async (entry: Entry) => {
        const databaseId = ids.create(entry.path)
        const file = await readText(entry)
        if (file === null) {
            left.push({ name: entry.path, reason: 'unreadable' })
            return
        }
        pages.push(createPage(entry.path, { kind: 'database', title: cutTitle(readName(getTableName(entry.path))), read: null }))
        const read = readCsvTable(file.replace(FILE_IN_CELL, ''))
        if (read === null) return
        const table = dropEmptyLines(read)
        const pieces = createCsvPieces(table).map((piece, index) => ({ ...piece, id: ids.create(`${entry.path}#${index}`) }))

        const columns = readCsvCells(table.head, table.separator).map((column) => column.trim())
        const rowFolder = getTableName(entry.path)
        const rowEntries =
            readNotionId(entry.path.replace(ALL_ROWS, '.csv')) === null
                ? []
                : written.filter((one) => one.kind === 'markdown' && getFolderPath(one.path) === rowFolder)
        const texts = await Promise.all(rowEntries.map(async (row) => readRowText(row.path, (await readText(row)) ?? '', columns)))
        const lineOf = matchRows(table, texts)
        const rowIds = (
            await Promise.all(pieces.map(({ id, count }) => Promise.all(Array.from({ length: count }, (_, index) => createRowId(id, index)))))
        ).flat()

        const rows = rowEntries.flatMap((row, index): ImportPage[] => {
            const id = rowIds[lineOf.get(row.path) ?? -1]
            const text = texts[index]
            if (id === undefined || text === undefined) return []
            rowPaths.add(row.path)
            owners.set(dropExtension(row.path), id)
            place(row.path, `${PAGE_PATH}${id}`)
            if (text.body === '') return []
            const readRow = async (lost: ReadonlySet<string>) => {
                const mover = createMover(row.path, lost)
                return createText(row, mover, { title: text.title, markdown: moveMarkdown(text.body, { resolve: mover.resolve, isPicture }) })
            }
            return [{ id, parentId: databaseId, path: row.path, kind: 'page', title: cutTitle(text.title), read: readRow }]
        })
        plannedTables.push({ depth: getDepth(entry.path), table: { databaseId, path: entry.path, pieces, rows } })
    }

    for (const entry of tables) await planTable(entry)

    written
        .filter(({ path }) => !rowPaths.has(path))
        .forEach((entry) =>
            pages.push(createPage(entry.path, { kind: 'page', title: cutTitle(readName(dropExtension(entry.path))), read: readPage(entry) })),
        )

    const isOnlyNotebook = notebooks.length === 1 && written.length === 0 && tables.length === 0
    for (const entry of notebooks) {
        const notes = readEnex((await readText(entry)) ?? '')
        if (notes.length === 0) left.push({ name: entry.path, reason: 'unreadable' })
        const folder = createPage(entry.path, { kind: 'folder', title: cutTitle(readName(dropExtension(entry.path))), read: null })
        if (!isOnlyNotebook && notes.length > 0) pages.push(folder)
        notes.forEach((note, index) => {
            const path = `${entry.path}/${index + 1}`
            note.files.forEach(({ name: fileName, type, read }, fileIndex) =>
                addFile(`${path}#${fileIndex}`, { name: fileName, path: `${path}/${fileName}`, type, read: () => Promise.resolve(read()) }),
            )
            const page = createPage(entry.path, { kind: 'page', title: cutTitle(note.title), read: readNote(entry, path, note) }, path)
            pages.push({ ...page, path: `${entry.path}/${note.title || index + 1}`, parentId: isOnlyNotebook ? folderId : folder.id })
        })
    }

    if (folderId !== null && pages.length > 0)
        pages.unshift({
            id: folderId,
            parentId,
            kind: 'folder',
            title: cutTitle(getArchiveName(chosen, shared.name, name)),
            path: '',
            read: null,
        })

    const getPageDepth = ({ path }: ImportPage) => (path === '' ? 0 : getDepth(path))
    const depths = [...new Set([...pages.map(getPageDepth), ...plannedTables.map(({ depth }) => depth)])].toSorted((left, right) => left - right)
    const steps = depths.flatMap((depth): ImportStep[] => [
        ...chunk(
            pages.filter((page) => getPageDepth(page) === depth),
            PAGES_AT_ONCE,
        ).map((some) => ({ type: 'pages', pages: some }) as const),
        ...plannedTables.filter((planned) => planned.depth === depth).map(({ table }) => ({ type: 'table', table }) as const),
    ])
    const rowCount = plannedTables.reduce((count, { table }) => count + table.pieces.reduce((sum, piece) => sum + piece.count, 0), 0)
    return { folderId, steps, files, left, count: pages.length + rowCount }
}
