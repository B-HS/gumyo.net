import type { MemoFile } from '@entities/memo/file/file.schema'

/** A file that the hub has. */
export const createMemoFile = (changes: Partial<MemoFile> & Pick<MemoFile, 'id'>): MemoFile => ({
    kind: 'file',
    name: `${changes.id}.zip`,
    mimeType: 'application/zip',
    sizeBytes: 1200,
    status: 'ready',
    width: null,
    height: null,
    durationMs: null,
    thumbnail: null,
    pageIds: [],
    createdAt: '2026-12-29T03:00:00.000Z',
    ...changes,
})
