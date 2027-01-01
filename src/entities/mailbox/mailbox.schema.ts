import { z } from 'zod'
import { entityIdSchema } from '@shared/api/api-envelope'

export const MAILBOX_PROVIDERS = ['gmail', 'naver', 'daum', 'imap'] as const
const MAILBOX_FOLDER_TYPES = ['inbox', 'starred', 'sent', 'drafts', 'trash', 'spam', 'archive', 'custom'] as const
export const MAILBOX_ACCOUNT_SYNC_STATUSES = ['pending', 'running', 'success', 'error'] as const

const LOCAL_FOLDER_PREFIX = '__local_'

const textSchema = z.string().catch('')
const nullableTextSchema = z.string().nullable().catch(null)
const numberSchema = z.number().catch(0)

export const emailAddressSchema = z.object({ name: textSchema, address: z.string() })

export type EmailAddress = z.output<typeof emailAddressSchema>

/** Reads the addresses of a message. The hub sends `null` for a missing list, and an entry without an address is left out. */
const emailAddressListSchema = z
    .array(z.unknown())
    .catch([])
    .transform((entries) =>
        entries.flatMap((entry) => {
            const { data } = emailAddressSchema.safeParse(entry)
            return data === undefined ? [] : [data]
        }),
    )

export const mailboxProviderSchema = z.enum(MAILBOX_PROVIDERS)
export const mailboxAccountSyncStatusSchema = z.enum(MAILBOX_ACCOUNT_SYNC_STATUSES)

export const mailboxAccountSchema = z.object({
    id: entityIdSchema,
    provider: mailboxProviderSchema.catch('imap'),
    email: z.string(),
    displayName: nullableTextSchema,
    signature: nullableTextSchema,
    isActive: z.boolean(),
    savesAttachments: z.boolean().catch(false),
    lastSyncAt: nullableTextSchema,
    lastSyncStatus: mailboxAccountSyncStatusSchema.nullable().catch(null),
})

export type MailboxProvider = z.output<typeof mailboxProviderSchema>
export type MailboxAccountSyncStatus = z.output<typeof mailboxAccountSyncStatusSchema>
export type MailboxAccount = z.output<typeof mailboxAccountSchema>

export const mailboxFolderSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    remoteFolderId: textSchema,
    name: textSchema,
    type: z.enum(MAILBOX_FOLDER_TYPES).catch('custom'),
    parentId: entityIdSchema.nullable().catch(null),
    messageCount: numberSchema,
    unreadCount: numberSchema,
})

export type MailboxFolder = z.output<typeof mailboxFolderSchema>

/** Whether a folder is on the mail server too. The hub keeps its own folder for drafts, which has nothing to fetch. */
export const isRemoteMailboxFolder = ({ remoteFolderId }: Pick<MailboxFolder, 'remoteFolderId'>) => !remoteFolderId.startsWith(LOCAL_FOLDER_PREFIX)

export const mailboxMessageSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    folderId: entityIdSchema,
    subject: nullableTextSchema,
    snippet: nullableTextSchema,
    fromAddress: emailAddressSchema.nullable().catch(null),
    toAddresses: emailAddressListSchema,
    isRead: z.boolean(),
    isStarred: z.boolean(),
    isDraft: z.boolean(),
    hasAttachments: z.boolean(),
    sentAt: nullableTextSchema,
    receivedAt: nullableTextSchema,
})

export type MailboxMessage = z.output<typeof mailboxMessageSchema>

const mailboxAttachmentSchema = z.object({
    id: entityIdSchema,
    filename: nullableTextSchema,
    mimeType: nullableTextSchema,
    sizeBytes: z.number().nullable().catch(null),
    isInline: z.boolean(),
    contentId: nullableTextSchema,
    assetId: entityIdSchema.nullable().catch(null),
    assetFolderId: nullableTextSchema,
})

export type MailboxAttachment = z.output<typeof mailboxAttachmentSchema>

const mailboxMessageContentSchema = mailboxMessageSchema.extend({
    ccAddresses: emailAddressListSchema,
    bccAddresses: emailAddressListSchema,
    bodyHtml: nullableTextSchema,
    bodyText: nullableTextSchema,
    threadId: nullableTextSchema,
    inReplyTo: nullableTextSchema,
})

export const mailboxMessageDetailSchema = mailboxMessageContentSchema.extend({
    messageIdHeader: nullableTextSchema,
    attachments: z.array(mailboxAttachmentSchema),
})

export type MailboxMessageDetail = z.output<typeof mailboxMessageDetailSchema>

export const mailboxDraftSchema = mailboxMessageContentSchema.extend({ references: nullableTextSchema })

export const mailboxUploadSchema = z.object({
    id: entityIdSchema,
    url: z.string(),
    filename: z.string(),
    mimeType: textSchema,
    sizeBytes: numberSchema,
    isInline: z.boolean(),
})

export type MailboxUpload = z.output<typeof mailboxUploadSchema>

export const mailboxSentSchema = z.object({ messageId: textSchema })

/** Accepts any `data` of a change whose answer no screen reads. */
export const mailboxAcknowledgementSchema = z.unknown()
