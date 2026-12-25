import { z } from 'zod'
import { entityIdSchema } from '@shared/api/api-envelope'

const MAILBOX_PROVIDERS = ['gmail', 'naver', 'daum', 'imap'] as const
const MAILBOX_FOLDER_TYPES = ['inbox', 'starred', 'sent', 'drafts', 'trash', 'spam', 'archive', 'custom'] as const
const HISTORICAL_SYNC_STATUSES = ['running', 'paused', 'completed', 'error'] as const

const textSchema = z.string().catch('')
const nullableTextSchema = z.string().nullable().catch(null)
const numberSchema = z.number().catch(0)

export const emailAddressSchema = z.object({ name: textSchema, address: z.string() })

export type EmailAddress = z.output<typeof emailAddressSchema>

/** Reads the addresses of a message. The hub sends `null` for a missing list, and an entry without an address is left out. */
export const emailAddressListSchema = z
    .array(z.unknown())
    .catch([])
    .transform((entries) =>
        entries.flatMap((entry) => {
            const { data } = emailAddressSchema.safeParse(entry)
            return data === undefined ? [] : [data]
        }),
    )

export const mailboxAccountSchema = z.object({
    id: entityIdSchema,
    provider: z.enum(MAILBOX_PROVIDERS).catch('imap'),
    email: z.string(),
    displayName: nullableTextSchema,
    signature: nullableTextSchema,
    isActive: z.boolean(),
    lastSyncAt: nullableTextSchema,
    lastSyncStatus: nullableTextSchema,
})

export type MailboxAccount = z.output<typeof mailboxAccountSchema>

export const mailboxAccountCreatedSchema = z.object({ id: entityIdSchema })

export const mailboxAccountTestSchema = z.object({ success: z.boolean(), error: z.string().optional().catch(undefined) })

export type MailboxAccountTest = z.output<typeof mailboxAccountTestSchema>

export const mailboxFolderSchema = z.object({
    id: entityIdSchema,
    accountId: entityIdSchema,
    name: textSchema,
    type: z.enum(MAILBOX_FOLDER_TYPES).catch('custom'),
    parentId: entityIdSchema.nullable().catch(null),
    messageCount: numberSchema,
    unreadCount: numberSchema,
})

export type MailboxFolder = z.output<typeof mailboxFolderSchema>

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

export const mailboxAttachmentSchema = z.object({
    id: entityIdSchema,
    filename: nullableTextSchema,
    mimeType: nullableTextSchema,
    sizeBytes: z.number().nullable().catch(null),
    isInline: z.boolean(),
    contentId: nullableTextSchema,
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

export type MailboxDraft = z.output<typeof mailboxDraftSchema>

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

export const mailboxSyncSchema = z.object({
    added: numberSchema,
    updated: numberSchema,
    deleted: numberSchema,
    durationMs: numberSchema,
    isSkipped: z.boolean().default(false),
})

export type MailboxSync = z.output<typeof mailboxSyncSchema>

/** Reads one batch of older messages. An unknown `totalEstimate` becomes 0, which the progress bar already treats as unknown. */
export const mailboxHistoricalSyncSchema = z.object({
    synced: numberSchema,
    totalEstimate: numberSchema,
    syncedSoFar: numberSchema,
    cursor: z.string().nullable(),
    hasMore: z.boolean(),
    folderId: entityIdSchema,
    sessionId: entityIdSchema,
})

export type MailboxHistoricalSync = z.output<typeof mailboxHistoricalSyncSchema>

export const mailboxSyncStatusSchema = z.object({
    lastSyncAt: nullableTextSchema,
    lastSyncStatus: nullableTextSchema,
    historicalSync: z
        .object({
            status: z.enum(HISTORICAL_SYNC_STATUSES).catch('error'),
            totalEstimate: numberSchema,
            syncedCount: numberSchema,
            progressPercent: numberSchema,
            startedAt: nullableTextSchema,
        })
        .nullable(),
})

export type MailboxSyncStatus = z.output<typeof mailboxSyncStatusSchema>

/** Accepts any `data` of a change whose answer no screen reads. */
export const mailboxAcknowledgementSchema = z.unknown()
