import { z } from 'zod'
import { mailAccountSyncStatusSchema } from '@entities/gumyo/mail-account/mail-account.schema'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const MAIL_SYNC_LOG_STATUSES = ['running', 'success', 'error'] as const
export const MAIL_SYNC_SESSION_STATUSES = ['running', 'paused', 'completed', 'error'] as const
export const MAIL_SYNC_TYPES = ['incremental', 'folder', 'historical'] as const

const logStatusSchema = z.enum(MAIL_SYNC_LOG_STATUSES)
const sessionStatusSchema = z.enum(MAIL_SYNC_SESSION_STATUSES)
const syncTypeSchema = z.enum(MAIL_SYNC_TYPES)

const syncResultFields = {
    syncType: syncTypeSchema,
    status: logStatusSchema,
    messagesAdded: countSchema.nullable(),
    messagesUpdated: countSchema.nullable(),
    messagesDeleted: countSchema.nullable(),
    durationMs: countSchema.nullable(),
    startedAt: isoDateStringSchema.nullable(),
    completedAt: isoDateStringSchema.nullable(),
}

const mailSyncStatusSchema = z.object({
    accountId: entityIdSchema,
    lastSyncAt: isoDateStringSchema.nullable(),
    lastSyncStatus: mailAccountSyncStatusSchema.nullable(),
    historicalSync: z
        .object({
            status: sessionStatusSchema,
            totalEstimate: countSchema.nullable(),
            syncedCount: countSchema.nullable(),
            progressPercent: z.number().nonnegative().nullable(),
            startedAt: isoDateStringSchema.nullable(),
        })
        .nullable(),
    latestLog: z.object({ id: entityIdSchema, ...syncResultFields }).nullable(),
    errorMessage: z.string().nullable(),
    folderId: entityIdSchema.nullable(),
    lastBatchAt: isoDateStringSchema.nullable(),
    hasMore: z.boolean(),
})

const mailSyncLogSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    accountEmail: z.string(),
    folderId: entityIdSchema.nullable(),
    folderName: z.string().nullable(),
    ...syncResultFields,
    errorMessage: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

const adminMailSyncLogSchema = mailSyncLogSchema.extend({ userId: z.string(), userEmail: z.string() })

const mailSyncSessionSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    accountEmail: z.string(),
    userId: z.string(),
    userEmail: z.string(),
    folderId: entityIdSchema.nullable(),
    folderName: z.string().nullable(),
    syncType: syncTypeSchema,
    status: sessionStatusSchema,
    isStalled: z.boolean(),
    syncedCount: countSchema,
    totalEstimate: countSchema.nullable(),
    startedAt: isoDateStringSchema.nullable(),
    lastBatchAt: isoDateStringSchema.nullable(),
    completedAt: isoDateStringSchema.nullable(),
})

const mailSyncResultSchema = z.object({
    added: countSchema,
    updated: countSchema,
    deleted: countSchema,
    durationMs: countSchema,
    isSkipped: z.boolean(),
})

const mailHistoryBatchSchema = z.object({
    synced: countSchema,
    totalEstimate: countSchema.nullable(),
    syncedSoFar: countSchema,
    cursor: z.string().nullable(),
    hasMore: z.boolean(),
    folderId: entityIdSchema,
    sessionId: entityIdSchema,
})

export const mailSyncStatusListApiSchema = createApiDataSchema(z.array(mailSyncStatusSchema))
export const mailSyncStatusApiSchema = createApiDataSchema(mailSyncStatusSchema)
export const ownMailSyncLogListApiSchema = createApiPageSchema(mailSyncLogSchema)
export const adminMailSyncLogListApiSchema = createApiPageSchema(adminMailSyncLogSchema)
export const mailSyncSessionListApiSchema = createApiPageSchema(mailSyncSessionSchema)
export const mailSyncResultApiSchema = createApiDataSchema(mailSyncResultSchema)
export const mailHistoryBatchApiSchema = createApiDataSchema(mailHistoryBatchSchema)

export type MailSyncLogStatus = z.infer<typeof logStatusSchema>
export type MailSyncSessionStatus = z.infer<typeof sessionStatusSchema>
export type MailSyncType = z.infer<typeof syncTypeSchema>
export type MailSyncStatus = z.infer<typeof mailSyncStatusSchema>
export type MailSyncLog = z.infer<typeof mailSyncLogSchema>
export type AdminMailSyncLog = z.infer<typeof adminMailSyncLogSchema>
export type MailSyncSession = z.infer<typeof mailSyncSessionSchema>
export type MailSyncResult = z.infer<typeof mailSyncResultSchema>
export type MailHistoryBatch = z.infer<typeof mailHistoryBatchSchema>

export type OwnMailSyncLogListQuery = { accountId?: number; status?: MailSyncLogStatus; page?: number; limit?: number }

/** `from` and `to` are days in Korea, like `2026-12-25`. */
type AdminMailSyncQuery<Status> = {
    accountId?: number
    userId?: string
    status?: Status
    syncType?: MailSyncType
    from?: string
    to?: string
    page?: number
    limit?: number
}

export type AdminMailSyncLogListQuery = AdminMailSyncQuery<MailSyncLogStatus>
export type MailSyncSessionListQuery = AdminMailSyncQuery<MailSyncSessionStatus>

/**
 * `cursor` is the one from the batch before. Without it the hub goes on with the interrupted round of the folder, if there is one.
 * Without `folderId` the hub takes the inbox, even when the interrupted round was about another folder.
 */
export type MailHistoryRequest = { accountId: number; folderId?: number; cursor?: string }
