import type { z } from 'zod'
import type { MailboxSyncStatus } from '@entities/mailbox/mailbox-sync.schema'
import type {
    MailboxAccount,
    MailboxAttachment,
    mailboxDraftSchema,
    MailboxFolder,
    MailboxMessage,
    MailboxMessageDetail,
    MailboxUpload,
} from '@entities/mailbox/mailbox.schema'

const TIMESTAMP = '2026-01-15T10:00:00Z'

export const createMailboxAccount = (changes: Partial<MailboxAccount> = {}): MailboxAccount => ({
    id: 1,
    provider: 'imap',
    email: 'test@example.com',
    displayName: 'Test User',
    signature: null,
    isActive: true,
    savesAttachments: false,
    lastSyncAt: TIMESTAMP,
    lastSyncStatus: 'success',
    ...changes,
})

export const createMailboxFolder = (changes: Partial<MailboxFolder> = {}): MailboxFolder => ({
    id: 1,
    accountId: 1,
    remoteFolderId: 'INBOX',
    name: 'Inbox',
    type: 'inbox',
    parentId: null,
    messageCount: 10,
    unreadCount: 3,
    ...changes,
})

export const createMailboxMessage = (changes: Partial<MailboxMessage> = {}): MailboxMessage => ({
    id: 1,
    accountId: 1,
    folderId: 1,
    subject: 'Test Subject',
    snippet: 'Test snippet...',
    fromAddress: { name: 'Alice', address: 'alice@example.com' },
    toAddresses: [{ name: 'Bob', address: 'bob@example.com' }],
    isRead: false,
    isStarred: false,
    isDraft: false,
    hasAttachments: false,
    sentAt: TIMESTAMP,
    receivedAt: TIMESTAMP,
    ...changes,
})

export const createMailboxAttachment = (changes: Partial<MailboxAttachment> = {}): MailboxAttachment => ({
    id: 1,
    filename: 'report.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    isInline: false,
    contentId: null,
    assetId: null,
    assetFolderId: null,
    ...changes,
})

export const createMailboxMessageDetail = (changes: Partial<MailboxMessageDetail> = {}): MailboxMessageDetail => ({
    ...createMailboxMessage(),
    ccAddresses: [],
    bccAddresses: [],
    bodyHtml: '<p>Test body</p>',
    bodyText: 'Test body',
    threadId: 'thread-1',
    messageIdHeader: '<msg-1@example.com>',
    inReplyTo: null,
    attachments: [],
    ...changes,
})

type MailboxDraft = z.output<typeof mailboxDraftSchema>

export const createMailboxDraft = (changes: Partial<MailboxDraft> = {}): MailboxDraft => ({
    ...createMailboxMessage({ isRead: true, isDraft: true }),
    ccAddresses: [],
    bccAddresses: [],
    bodyHtml: '<p>Test body</p>',
    bodyText: 'Test body',
    threadId: null,
    inReplyTo: null,
    references: null,
    ...changes,
})

export const createMailboxUpload = (changes: Partial<MailboxUpload> = {}): MailboxUpload => ({
    id: 1,
    url: 'https://files.example.com/report.pdf',
    filename: 'report.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    isInline: false,
    ...changes,
})

export const createMailboxPage = <Item>(data: Item[], { page = 1, totalPages = 1 } = {}) => ({
    data,
    pagination: { page, limit: 20, total: data.length, totalPages },
})

type HistoricalSync = NonNullable<MailboxSyncStatus['historicalSync']>

/** `historicalSync` needs only the values that the test is about. */
export const createMailboxSyncStatus = ({ historicalSync = null }: { historicalSync?: Partial<HistoricalSync> | null } = {}) => ({
    accountId: 1,
    lastSyncAt: null,
    lastSyncStatus: null,
    historicalSync:
        historicalSync === null ? null : { totalEstimate: null, syncedCount: null, progressPercent: null, startedAt: null, ...historicalSync },
    latestLog: null,
    errorMessage: null,
    folderId: null,
    lastBatchAt: null,
    hasMore: historicalSync !== null,
})
