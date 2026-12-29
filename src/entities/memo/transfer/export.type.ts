export const EXPORT_FORMATS = ['markdown', 'html'] as const

export type ExportFormat = (typeof EXPORT_FORMATS)[number]

/** Where something goes in the archive. Neither path has an extension. */
export type ExportItem = { id: string; path: string; title: string; updatedAt: string }

export type ExportTable = { sourceId: string; path: string }

/** A locked memo that this device has opened, because the hub cannot. */
export type OpenedMemo = { id: string; markdown: string; files: readonly { id: string; name: string; type: string; content: Blob }[] }

export type ExportJob = {
    format: ExportFormat
    items: readonly ExportItem[]
    tables: readonly ExportTable[]
    opened: readonly OpenedMemo[]
    /** Links to memos that are not in the archive lead to the app. */
    origin: string
    language: string
}

/** `missing-file` is for a file whose content nobody has, or that this browser may not read. */
export type ExportLeft = { name: string; reason: 'locked' | 'gone' | 'missing-file' | 'refused' }

export type ExportResult = { archive: Blob; left: readonly ExportLeft[]; count: number }
