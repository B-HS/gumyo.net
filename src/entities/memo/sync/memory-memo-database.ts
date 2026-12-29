import type { MemoPage } from '@entities/memo/page/page.schema'
import { type MemoDatabase, sortQueue } from '@entities/memo/sync/memo-database'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'

/** Keeps the memos until the page is closed, for a browser that lets a site store nothing. */
export const createMemoryMemoDatabase = (): MemoDatabase => {
    const pages = new Map<string, MemoPage>()
    const queue = new Map<string, QueuedOperation>()
    const progress: { cursor: string | null } = { cursor: null }

    const readQueue = () => sortQueue([...queue.values()])

    return {
        readAll: async () => ({ pages: [...pages.values()], queue: readQueue(), cursor: progress.cursor }),
        readProgress: async () => ({ queue: readQueue(), cursor: progress.cursor }),
        enqueue: async (added) => added.forEach((queued) => queue.set(queued.id, queued)),
        commit: async ({ pages: changed, deletedPageIds, cursor, doneIds }) => {
            changed.forEach((page) => pages.set(page.id, page))
            deletedPageIds.forEach((id) => pages.delete(id))
            doneIds.forEach((id) => queue.delete(id))
            progress.cursor = cursor
        },
        destroy: async () => {
            pages.clear()
            queue.clear()
            progress.cursor = null
        },
    }
}
