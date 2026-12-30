import { z } from 'zod'
import { createMailboxUrl } from '@entities/mailbox/mailbox-request'
import {
    mailboxHistoryBatchSchema,
    type MailboxHistoryParams,
    mailboxSyncResultSchema,
    mailboxSyncStatusSchema,
} from '@entities/mailbox/mailbox-sync.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'

const STATUS_PATH = '/api/mail/sync/status'

const statusApiSchema = createApiDataSchema(mailboxSyncStatusSchema)
const statusListApiSchema = createApiDataSchema(z.array(mailboxSyncStatusSchema))
const resultApiSchema = createApiDataSchema(mailboxSyncResultSchema)
const historyBatchApiSchema = createApiDataSchema(mailboxHistoryBatchSchema)

export const getMailboxSyncStatuses = (request: HubRequest = fetchHub) => request(STATUS_PATH, statusListApiSchema)

export const getMailboxSyncStatus = (accountId: number, request: HubRequest = fetchHub) => request(STATUS_PATH, statusApiSchema, { accountId })

/** Fetches new messages of one account and waits until it ends. */
export const syncMailbox = (params: { accountId: number; folderId?: number }, timeoutMs?: number) =>
    clientFetch(createMailboxUrl('/sync'), resultApiSchema, { method: 'POST', body: params, timeoutMs })

/** Fetches one batch of older messages. */
export const syncMailboxHistory = (params: MailboxHistoryParams, timeoutMs?: number) =>
    clientFetch(createMailboxUrl('/sync/historical'), historyBatchApiSchema, { method: 'POST', body: params, timeoutMs })
