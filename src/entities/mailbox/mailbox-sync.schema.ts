import { z } from 'zod'
import { mailboxAccountSyncStatusSchema } from '@entities/mailbox/mailbox.schema'
import { countSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const MAILBOX_SYNC_LOG_STATUSES = ['running', 'success', 'error'] as const
export const MAILBOX_SYNC_SESSION_STATUSES = ['running', 'paused', 'completed', 'error'] as const
export const MAILBOX_SYNC_TYPES = ['incremental', 'folder', 'historical'] as const

/** What the record of one synchronization holds. */
export const mailboxSyncOutcomeShape = {
    syncType: z.enum(MAILBOX_SYNC_TYPES),
    status: z.enum(MAILBOX_SYNC_LOG_STATUSES),
    messagesAdded: countSchema.nullable(),
    messagesUpdated: countSchema.nullable(),
    messagesDeleted: countSchema.nullable(),
    durationMs: countSchema.nullable(),
    startedAt: isoDateStringSchema.nullable(),
    completedAt: isoDateStringSchema.nullable(),
}

/** `historicalSync` is about older mail that someone is fetching right now. An interrupted round only shows in `hasMore`. */
export const mailboxSyncStatusSchema = z.object({
    accountId: entityIdSchema,
    lastSyncAt: isoDateStringSchema.nullable(),
    lastSyncStatus: mailboxAccountSyncStatusSchema.nullable(),
    historicalSync: z
        .object({
            status: z.enum(MAILBOX_SYNC_SESSION_STATUSES),
            totalEstimate: countSchema.nullable(),
            syncedCount: countSchema.nullable(),
            progressPercent: z.number().nonnegative().nullable(),
            startedAt: isoDateStringSchema.nullable(),
        })
        .nullable(),
    latestLog: z.object({ id: entityIdSchema, ...mailboxSyncOutcomeShape }).nullable(),
    errorMessage: z.string().nullable(),
    folderId: entityIdSchema.nullable(),
    lastBatchAt: isoDateStringSchema.nullable(),
    hasMore: z.boolean(),
})

/** `isSkipped` tells that another synchronization of the account was running, so nothing was done. */
export const mailboxSyncResultSchema = z.object({
    added: countSchema,
    updated: countSchema,
    deleted: countSchema,
    durationMs: countSchema,
    isSkipped: z.boolean(),
})

export const mailboxHistoryBatchSchema = z.object({
    synced: countSchema,
    totalEstimate: countSchema.nullable(),
    syncedSoFar: countSchema,
    cursor: z.string().nullable(),
    hasMore: z.boolean(),
    folderId: entityIdSchema,
    sessionId: entityIdSchema,
})

export type MailboxSyncStatus = z.output<typeof mailboxSyncStatusSchema>
export type MailboxSyncResult = z.output<typeof mailboxSyncResultSchema>
export type MailboxHistoryBatch = z.output<typeof mailboxHistoryBatchSchema>

/**
 * `cursor` is the one from the batch before. Without it the hub goes on with the interrupted round of the folder, if there is one.
 * Without `folderId` the hub takes the inbox, even when the interrupted round was about another folder.
 */
export type MailboxHistoryParams = { accountId: number; folderId?: number; cursor?: string }
