import type { MemoPage } from '@entities/memo/page/page.schema'

/** Why something of an archive is not in the memos, or not all of it. */
export type ImportReason =
    | 'unreadable'
    | 'encrypted'
    | 'too-long'
    | 'file-refused'
    | 'unused-file'
    | 'refused'
    /** The table came, but not what is written on the pages of its rows. */
    | 'rows-unmatched'
    /** So many cells say something that their property cannot say. */
    | 'cells-lost'

export type ImportLeft = { name: string; reason: ImportReason; count?: number }

export type ImportText = { title: string; markdown: string; fileIds: readonly string[]; createdAt: string | null; updatedAt: string | null }

export type ImportPage = Pick<MemoPage, 'id' | 'parentId' | 'title'> & {
    kind: 'page' | 'folder' | 'database'
    /** Where it stands in the archive. */
    path: string
    /** Files that the hub did not take are left out of the text. */
    read: ((lostFileIds: ReadonlySet<string>) => Promise<ImportText>) | null
}

export type ImportFile = { id: string; name: string; path: string; type: string; read: () => Promise<Blob> }

export type ImportTable = {
    databaseId: string
    path: string
    pieces: readonly { id: string; csv: string; count: number }[]
    /** Rows that have a text. They are there once the pieces are sent, with these ids. */
    rows: readonly ImportPage[]
}

/** One after the other. What lies above comes before what lies below it. */
export type ImportStep = { type: 'pages'; pages: readonly ImportPage[] } | { type: 'table'; table: ImportTable }

export type ImportPlan = {
    /** The folder that everything goes into, or `null` for a single memo. */
    folderId: string | null
    steps: readonly ImportStep[]
    files: ReadonlyMap<string, ImportFile>
    left: readonly ImportLeft[]
    /** How many memos, folders and rows there are. */
    count: number
}

/** How far an import has come. The same files and `seed` lead to the same steps and ids, so that it can go on later. */
export type ImportProgress = {
    doneSteps: number
    /** What was gone through, also when the hub did not take it. */
    doneCount: number
    importedCount: number
    left: readonly ImportLeft[]
    usedFileIds: readonly string[]
    lostFileIds: readonly string[]
}

export type ImportJob = {
    seed: string
    files: readonly File[]
    /** Where the new folder for the memos is made. */
    parentId: string | null
    /** Where a single memo goes, which gets no folder of its own. */
    memoParentId: string | null
    /** For the new folder, when the files have no name of their own. */
    name: string
    progress: ImportProgress
}

export const EMPTY_PROGRESS: ImportProgress = { doneSteps: 0, doneCount: 0, importedCount: 0, left: [], usedFileIds: [], lostFileIds: [] }
