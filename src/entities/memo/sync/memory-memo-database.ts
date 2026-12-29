import type { MemoPage } from '@entities/memo/page/page.schema'
import { type BodyEdit, type MemoDatabase, sortQueue, type StoredBody } from '@entities/memo/sync/memo-database'
import type { MemoSettings } from '@entities/memo/settings/settings.schema'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'

/** Keeps the memos until the page is closed, for a browser that lets a site store nothing. */
export const createMemoryMemoDatabase = (): MemoDatabase => {
    const pages = new Map<string, MemoPage>()
    const queue = new Map<string, QueuedOperation>()
    const bodies = new Map<string, StoredBody>()
    const edits = new Map<number, BodyEdit>()
    const progress: { cursor: string | null; lastKey: number; settings: MemoSettings | null } = { cursor: null, lastKey: 0, settings: null }

    const readQueue = () => sortQueue([...queue.values()])

    return {
        readAll: async () => ({ pages: [...pages.values()], queue: readQueue(), cursor: progress.cursor, settings: progress.settings }),
        readProgress: async () => ({ queue: readQueue(), cursor: progress.cursor }),
        enqueue: async (added) => added.forEach((queued) => queue.set(queued.id, queued)),
        commit: async ({ pages: changed, deletedPageIds, cursor, doneIds, settings }) => {
            changed.forEach((page) => pages.set(page.id, page))
            deletedPageIds.forEach((id) => {
                pages.delete(id)
                bodies.delete(id)
            })
            doneIds.forEach((id) => queue.delete(id))
            progress.cursor = cursor
            progress.settings = settings ?? progress.settings
        },
        readBody: async (pageId) => ({
            body: bodies.get(pageId) ?? null,
            edits: [...edits.values()].filter((edit) => edit.pageId === pageId),
        }),
        readEdits: async () => [...edits.values()],
        addEdit: async (edit) => {
            progress.lastKey += 1
            edits.set(progress.lastKey, { ...edit, key: progress.lastKey })
        },
        commitBody: async ({ pageId, change, doneKeys }) => {
            const stored = bodies.get(pageId) ?? null
            const body = change === null ? stored : change(stored)
            if (body !== null) bodies.set(pageId, body)
            doneKeys.forEach((key) => edits.delete(key))
            return body
        },
        writeSettings: async (settings) => {
            progress.settings = settings
        },
        destroy: async () => {
            pages.clear()
            queue.clear()
            bodies.clear()
            edits.clear()
            progress.cursor = null
            progress.settings = null
        },
    }
}
