import type { MailboxHistoryBatch, MailboxHistoryParams } from '@entities/mailbox/mailbox-sync.schema'

type FetchMailboxHistoryOptions = MailboxHistoryParams & {
    fetchBatch: (params: MailboxHistoryParams) => Promise<MailboxHistoryBatch>
    onBatch: (batch: MailboxHistoryBatch, count: number) => void
    /** Asked before every batch. */
    shouldStop: () => boolean
}

const MAX_BATCHES = 10_000

/**
 * Fetches the older messages of one folder batch by batch, each from where the one before ended. A failed batch rejects.
 * @returns `stalled` when the hub answers with the same position twice, and `batch-limit` when it never ends
 */
export const fetchMailboxHistory = async ({ accountId, folderId, cursor, fetchBatch, onBatch, shouldStop }: FetchMailboxHistoryOptions) => {
    let position = { folderId, cursor }

    for (let count = 1; count <= MAX_BATCHES; count += 1) {
        if (shouldStop()) return 'stopped'

        const batch = await fetchBatch({ accountId, ...position })
        onBatch(batch, count)
        if (!batch.hasMore) return 'completed'

        const nextCursor = batch.cursor ?? undefined
        if (nextCursor === position.cursor) return 'stalled'
        position = { folderId: batch.folderId, cursor: nextCursor }
    }
    return 'batch-limit'
}
