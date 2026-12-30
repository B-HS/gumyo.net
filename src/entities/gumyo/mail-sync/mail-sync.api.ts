import {
    type AdminMailSyncLogListQuery,
    adminMailSyncLogListApiSchema,
    type MailSyncSessionListQuery,
    mailSyncSessionListApiSchema,
    type OwnMailSyncLogListQuery,
    ownMailSyncLogListApiSchema,
} from '@entities/gumyo/mail-sync/mail-sync.schema'
import { fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { toKstRange } from '@shared/gumyo/lib/date-range'

const ADMIN_PATH = '/api/mail/admin'

export const getOwnMailSyncLogs = (query: OwnMailSyncLogListQuery, request: HubRequest = fetchHub) =>
    request('/api/mail/sync/logs', ownMailSyncLogListApiSchema, query)

export const getAdminMailSyncLogs = (query: AdminMailSyncLogListQuery, request: HubRequest = fetchHub) =>
    request(`${ADMIN_PATH}/sync-logs`, adminMailSyncLogListApiSchema, { ...query, ...toKstRange(query) })

export const getMailSyncSessions = (query: MailSyncSessionListQuery, request: HubRequest = fetchHub) =>
    request(`${ADMIN_PATH}/sync-sessions`, mailSyncSessionListApiSchema, { ...query, ...toKstRange(query) })
