import {
    type AdminMailSyncLogListQuery,
    adminMailSyncLogListApiSchema,
    type MailHistoryRequest,
    type MailSyncSessionListQuery,
    mailHistoryBatchApiSchema,
    mailSyncResultApiSchema,
    mailSyncSessionListApiSchema,
    mailSyncStatusApiSchema,
    mailSyncStatusListApiSchema,
    type OwnMailSyncLogListQuery,
    ownMailSyncLogListApiSchema,
} from '@entities/gumyo/mail-sync/mail-sync.schema'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { toKstRange } from '@shared/gumyo/lib/date-range'

const OWN_PATH = '/api/mail/sync'
const ADMIN_PATH = '/api/mail/admin'

export const getMailSyncStatuses = (request: HubRequest = fetchHub) => request(`${OWN_PATH}/status`, mailSyncStatusListApiSchema)

export const getMailSyncStatus = (accountId: number, request: HubRequest = fetchHub) =>
    request(`${OWN_PATH}/status`, mailSyncStatusApiSchema, { accountId })

export const getOwnMailSyncLogs = (query: OwnMailSyncLogListQuery, request: HubRequest = fetchHub) =>
    request(`${OWN_PATH}/logs`, ownMailSyncLogListApiSchema, query)

export const getAdminMailSyncLogs = (query: AdminMailSyncLogListQuery, request: HubRequest = fetchHub) =>
    request(`${ADMIN_PATH}/sync-logs`, adminMailSyncLogListApiSchema, { ...query, ...toKstRange(query) })

export const getMailSyncSessions = (query: MailSyncSessionListQuery, request: HubRequest = fetchHub) =>
    request(`${ADMIN_PATH}/sync-sessions`, mailSyncSessionListApiSchema, { ...query, ...toKstRange(query) })

/** Synchronizes one own account and waits until it ends. */
export const syncMail = (accountId: number) => clientFetch(createHubUrl(OWN_PATH), mailSyncResultApiSchema, { method: 'POST', body: { accountId } })

/** Fetches one batch of older mail. */
export const syncMailHistory = (request: MailHistoryRequest) =>
    clientFetch(createHubUrl(`${OWN_PATH}/historical`), mailHistoryBatchApiSchema, { method: 'POST', body: request })
