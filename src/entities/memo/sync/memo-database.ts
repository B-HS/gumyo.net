import type { MemoPage } from '@entities/memo/page/page.schema'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'

export type MemoCommit = {
    pages: readonly MemoPage[]
    deletedPageIds: readonly string[]
    /** Where the next request for changes goes on. `null` while a first read is not complete. */
    cursor: string | null
    /** Changes that the hub has answered. */
    doneIds: readonly string[]
}

/** What this device keeps for one user. */
export type MemoDatabase = {
    readAll: () => Promise<{ pages: MemoPage[]; queue: QueuedOperation[]; cursor: string | null }>
    readProgress: () => Promise<{ queue: QueuedOperation[]; cursor: string | null }>
    enqueue: (queue: readonly QueuedOperation[]) => Promise<void>
    commit: (commit: MemoCommit) => Promise<void>
    /** Deletes everything. The database cannot be used afterwards. */
    destroy: () => Promise<void>
}

export const sortQueue = (queue: readonly QueuedOperation[]) => queue.toSorted((left, right) => left.order - right.order)
