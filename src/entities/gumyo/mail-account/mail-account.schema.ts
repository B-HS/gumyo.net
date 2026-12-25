import { z } from 'zod'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const MAIL_PROVIDERS = ['gmail', 'naver', 'daum', 'imap'] as const
export const MAIL_ACCOUNT_SYNC_STATUSES = ['pending', 'running', 'success', 'error'] as const

/** Longest values that the hub accepts. */
export const MAIL_ACCOUNT_LIMIT = { EMAIL: 255, DISPLAY_NAME: 100, SIGNATURE: 10_000, USERNAME: 255, PASSWORD: 256, HOST: 255, PORT: 65_535 } as const

const LOCAL_FOLDER_PREFIX = '__local_'

/** Korean sentences for the failures of mail. Pass them to `getConsoleErrorMessage`. */
export const MAIL_ERROR_MESSAGE = {
    MAIL_ACCOUNT_NOT_FOUND: '이미 없는 메일 계정입니다.',
    MAIL_ACCOUNT_ALREADY_EXISTS: '이미 연결한 메일 계정입니다.',
    MAIL_ACCOUNT_LIMIT_EXCEEDED: '메일 계정은 10개까지 연결할 수 있습니다.',
    MAIL_ACCOUNT_INACTIVE: '사용이 중지된 계정입니다. 다시 켠 뒤 시도하세요.',
    MAIL_CREDENTIALS_INVALID: '저장된 로그인 정보를 쓸 수 없습니다. 연결 정보를 다시 저장해야 합니다.',
    MAIL_PROVIDER_ERROR: '메일 서버에 연결하지 못했습니다. 이유는 동기화 기록에 있습니다.',
} as const

export const mailProviderSchema = z.enum(MAIL_PROVIDERS)
export const mailAccountSyncStatusSchema = z.enum(MAIL_ACCOUNT_SYNC_STATUSES)

const portSchema = z.number().int().positive()

const mailAccountOverviewSchema = z.object({
    id: entityIdSchema,
    userId: z.string(),
    userEmail: z.string(),
    provider: mailProviderSchema,
    email: z.string(),
    isActive: z.boolean(),
    lastSyncAt: isoDateStringSchema.nullable(),
    lastSyncStatus: mailAccountSyncStatusSchema.nullable(),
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

const ownMailAccountSchema = z.object({
    id: entityIdSchema,
    provider: mailProviderSchema,
    email: z.string(),
    displayName: z.string().nullable(),
    signature: z.string().nullable(),
    isActive: z.boolean(),
    lastSyncAt: isoDateStringSchema.nullable(),
    lastSyncStatus: mailAccountSyncStatusSchema.nullable(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

const mailConnectionSchema = z.object({
    username: z.string(),
    hasPassword: z.boolean(),
    imapHost: z.string(),
    imapPort: portSchema,
    imapTls: z.boolean(),
    smtpHost: z.string(),
    smtpPort: portSchema,
    smtpTls: z.boolean(),
})

const mailFolderSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    remoteFolderId: z.string(),
    name: z.string(),
    type: z.string(),
    messageCount: countSchema,
    unreadCount: countSchema,
})

const mailServerDefaultsSchema = z.object({ host: z.string().nullable(), port: portSchema, tls: z.boolean() })

const mailProviderOptionSchema = z.object({
    id: mailProviderSchema,
    method: z.enum(['oauth', 'password']),
    isAvailable: z.boolean(),
    imap: mailServerDefaultsSchema.nullable(),
    smtp: mailServerDefaultsSchema.nullable(),
})

const mailServerTestSchema = z.object({ success: z.boolean(), error: z.string().optional() })

const mailConnectionTestSchema = mailServerTestSchema.extend({ imap: mailServerTestSchema, smtp: mailServerTestSchema })

export const adminMailAccountListApiSchema = createApiPageSchema(mailAccountOverviewSchema)
export const adminMailAccountApiSchema = createApiDataSchema(mailAccountOverviewSchema.extend({ folders: z.array(mailFolderOverviewSchema) }))
export const ownMailAccountListApiSchema = createApiDataSchema(z.array(ownMailAccountSchema))
export const ownMailAccountApiSchema = createApiDataSchema(ownMailAccountSchema.extend({ connection: mailConnectionSchema.nullable() }))
export const mailFolderListApiSchema = createApiDataSchema(z.array(mailFolderSchema))
export const mailProviderListApiSchema = createApiDataSchema(z.array(mailProviderOptionSchema))
export const mailConnectionTestApiSchema = createApiDataSchema(mailConnectionTestSchema)
export const mailAccountActivityApiSchema = createApiDataSchema(z.object({ id: entityIdSchema, isActive: z.boolean() }))
export const mailSyncStartApiSchema = createApiDataSchema(z.object({ accountId: entityIdSchema, state: z.enum(['started', 'already-running']) }))
export const createdMailAccountApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))
export const updatedMailAccountApiSchema = createApiDataSchema(z.object({ updated: z.literal(true) }))
export const deletedMailAccountApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))

export type MailProvider = z.infer<typeof mailProviderSchema>
export type MailAccountSyncStatus = z.infer<typeof mailAccountSyncStatusSchema>
export type AdminMailAccount = z.infer<typeof mailAccountOverviewSchema>
export type AdminMailAccountDetail = z.infer<typeof adminMailAccountApiSchema>
export type AdminMailFolder = z.infer<typeof mailFolderOverviewSchema>
export type OwnMailAccount = z.infer<typeof ownMailAccountSchema>
export type OwnMailAccountDetail = z.infer<typeof ownMailAccountApiSchema>
export type MailConnection = z.infer<typeof mailConnectionSchema>
export type MailFolder = z.infer<typeof mailFolderSchema>
export type MailProviderOption = z.infer<typeof mailProviderOptionSchema>
export type MailConnectionTest = z.infer<typeof mailConnectionTestSchema>

/** Whether a folder is on the mail server too. The hub keeps its own folder for drafts, which has nothing to fetch. */
export const isRemoteMailFolder = ({ remoteFolderId }: MailFolder) => !remoteFolderId.startsWith(LOCAL_FOLDER_PREFIX)

export type AdminMailAccountListQuery = {
    q?: string
    userId?: string
    provider?: MailProvider
    isActive?: boolean
    lastSyncStatus?: MailAccountSyncStatus
    page?: number
    limit?: number
}

type MailServerOptions = { imapPort?: number; imapTls?: boolean; smtpPort?: number; smtpTls?: boolean }

type NewMailAccountBase = MailServerOptions & {
    email: string
    displayName?: string
    signature?: string
    credentials: { username?: string; password: string }
}

/** An account that signs in with a password. Gmail is connected at the hub instead, because it takes no password. */
export type NewMailAccount = NewMailAccountBase &
    ({ provider: 'naver' | 'daum'; imapHost?: string; smtpHost?: string } | { provider: 'imap'; imapHost: string; smtpHost: string })

/** `null` clears the name or the signature. A missing value stays as it is. */
export type MailAccountChanges = { displayName?: string | null; signature?: string | null; isActive?: boolean }

/** `null` returns to the server of the provider. The hub wants the password again when it would be sent to another server or without TLS. */
export type MailConnectionChanges = {
    credentials?: { username?: string | null; password: string }
    imapHost?: string | null
    imapPort?: number | null
    imapTls?: boolean
    smtpHost?: string | null
    smtpPort?: number | null
    smtpTls?: boolean
}
