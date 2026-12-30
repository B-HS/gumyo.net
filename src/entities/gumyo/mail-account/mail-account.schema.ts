import { z } from 'zod'
import {
    type MailboxAccountSyncStatus,
    mailboxAccountSyncStatusSchema,
    type MailboxProvider,
    mailboxProviderSchema,
} from '@entities/mailbox/mailbox.schema'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { ownerShape } from '@shared/gumyo/lib/owner-shape'

/** Korean sentences for the failures of mail. Pass them to `getConsoleErrorMessage`. */
export const MAIL_ERROR_MESSAGE = {
    MAIL_ACCOUNT_NOT_FOUND: '이미 없는 메일 계정입니다.',
    MAIL_ACCOUNT_ALREADY_EXISTS: '이미 연결한 메일 계정입니다.',
    MAIL_ACCOUNT_LIMIT_EXCEEDED: '메일 계정은 10개까지 연결할 수 있습니다.',
    MAIL_ACCOUNT_INACTIVE: '사용이 중지된 계정입니다. 다시 켠 뒤 시도하세요.',
    MAIL_CREDENTIALS_INVALID: '저장된 로그인 정보를 쓸 수 없습니다. 연결 정보를 다시 저장해야 합니다.',
    MAIL_PROVIDER_ERROR: '메일 서버에 연결하지 못했습니다. 이유는 동기화 기록에 있습니다.',
} as const

const mailAccountOverviewSchema = z.object({
    id: entityIdSchema,
    ...ownerShape,
    provider: mailboxProviderSchema,
    email: z.string(),
    isActive: z.boolean(),
    lastSyncAt: isoDateStringSchema.nullable(),
    lastSyncStatus: mailboxAccountSyncStatusSchema.nullable(),
    lastError: z.string().nullable(),
    folderCount: countSchema,
    messageCount: countSchema,
    createdAt: isoDateStringSchema,
})

const mailFolderOverviewSchema = z.object({
    id: entityIdSchema,
    name: z.string(),
    type: z.string(),
    messageCount: countSchema,
    unreadCount: countSchema,
    lastReceivedAt: isoDateStringSchema.nullable(),
})

export const adminMailAccountListApiSchema = createApiPageSchema(mailAccountOverviewSchema)
export const adminMailAccountApiSchema = createApiDataSchema(mailAccountOverviewSchema.extend({ folders: z.array(mailFolderOverviewSchema) }))
export const mailAccountActivityApiSchema = createApiDataSchema(z.object({ id: entityIdSchema, isActive: z.boolean() }))
export const mailSyncStartApiSchema = createApiDataSchema(z.object({ accountId: entityIdSchema, state: z.enum(['started', 'already-running']) }))

export type AdminMailAccount = z.infer<typeof mailAccountOverviewSchema>
export type AdminMailFolder = z.infer<typeof mailFolderOverviewSchema>

export type AdminMailAccountListQuery = {
    q?: string
    userId?: string
    provider?: MailboxProvider
    isActive?: boolean
    lastSyncStatus?: MailboxAccountSyncStatus
    page?: number
    limit?: number
}
