import type { EmailAddress, MailboxAccount } from '@entities/mailbox/mailbox.schema'

type MailCopyRecipients = {
    cc?: EmailAddress[]
    bcc?: EmailAddress[]
}

export type SendMailParams = MailCopyRecipients & {
    accountId: number
    to: EmailAddress[]
    subject: string
    bodyHtml: string
    bodyText?: string
    attachmentIds?: number[]
}

export type ReplyMailParams = MailCopyRecipients & {
    bodyHtml: string
    to?: EmailAddress[]
    attachmentIds?: number[]
}

export type ForwardMailParams = MailCopyRecipients & {
    to: EmailAddress[]
    bodyHtml?: string
    attachmentIds?: number[]
}

export type CreateImapAccountParams = {
    provider: Exclude<MailboxAccount['provider'], 'gmail'>
    email: string
    displayName?: string
    credentials: { username?: string; password: string }
    imapHost?: string
    imapPort?: number
    imapTls?: boolean
    smtpHost?: string
    smtpPort?: number
    smtpTls?: boolean
}

export type CreateGmailAccountParams = {
    provider: 'gmail'
    email: string
    betterAuthAccountId: string
}

export type CreateMailboxAccountParams = CreateImapAccountParams | CreateGmailAccountParams

export type UpdateMailboxAccountParams = Partial<Pick<MailboxAccount, 'displayName' | 'isActive' | 'signature'>>

export type MailboxMessageListParams = {
    accountId?: number
    folderId?: number
    isRead?: boolean
    isStarred?: boolean
    limit?: number
}

export type MailboxSearchParams = MailboxMessageListParams & {
    q?: string
    fromAddress?: string
    toAddress?: string
    hasAttachment?: boolean
    dateFrom?: string
    dateTo?: string
    excludeJunk?: boolean
}

export type MailboxSenderDomainParams = {
    accountId?: number
    folderId?: number
    domain?: string
    limit: number
}

/** Names the messages to mark as read: those of the folder, or those of the whole account when no folder is given. */
export type MarkAllMessagesReadParams = {
    accountId?: number
    folderId?: number
}

export type MoveMessagesParams = {
    messageIds: number[]
    targetFolderId: number
}

export type SyncMailboxParams = {
    accountId: number
    folderId?: number
}

export type SyncMailboxHistoryParams = {
    accountId: number
    batchSize?: number
    cursor?: string
}

export type UpdateMailboxDraftParams = MailCopyRecipients & {
    accountId?: number
    to?: EmailAddress[]
    subject?: string
    bodyHtml?: string
    bodyText?: string
    inReplyTo?: string
    references?: string
}

export type CreateMailboxDraftParams = UpdateMailboxDraftParams & {
    accountId: number
    replyToMessageId?: number
}
