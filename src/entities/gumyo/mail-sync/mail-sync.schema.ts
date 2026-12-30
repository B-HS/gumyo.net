import { z } from 'zod'
import {
    MAILBOX_SYNC_LOG_STATUSES,
    MAILBOX_SYNC_SESSION_STATUSES,
    MAILBOX_SYNC_TYPES,
    mailboxSyncOutcomeShape,
} from '@entities/mailbox/mailbox-sync.schema'
import { countSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { ownerShape } from '@shared/gumyo/lib/owner-shape'

const logStatusSchema = z.enum(MAILBOX_SYNC_LOG_STATUSES)
const sessionStatusSchema = z.enum(MAILBOX_SYNC_SESSION_STATUSES)
const syncTypeSchema = z.enum(MAILBOX_SYNC_TYPES)

const mailSyncLogSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    accountEmail: z.string(),
    folderId: entityIdSchema.nullable(),
    folderName: z.string().nullable(),
    ...mailboxSyncOutcomeShape,
    errorMessage: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

const adminMailSyncLogSchema = mailSyncLogSchema.extend(ownerShape)

const mailSyncSessionSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    accountEmail: z.string(),
    ...ownerShape,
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

export const ownMailSyncLogListApiSchema = createApiPageSchema(mailSyncLogSchema)
export const adminMailSyncLogListApiSchema = createApiPageSchema(adminMailSyncLogSchema)
export const mailSyncSessionListApiSchema = createApiPageSchema(mailSyncSessionSchema)

export type MailSyncLogStatus = z.infer<typeof logStatusSchema>
export type MailSyncSessionStatus = z.infer<typeof sessionStatusSchema>
export type MailSyncType = z.infer<typeof syncTypeSchema>
export type MailSyncLog = z.infer<typeof mailSyncLogSchema>
export type AdminMailSyncLog = z.infer<typeof adminMailSyncLogSchema>
export type MailSyncSession = z.infer<typeof mailSyncSessionSchema>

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
