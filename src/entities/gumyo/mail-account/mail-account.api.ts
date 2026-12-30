import {
    type AdminMailAccountListQuery,
    adminMailAccountApiSchema,
    adminMailAccountListApiSchema,
    mailAccountActivityApiSchema,
    mailSyncStartApiSchema,
} from '@entities/gumyo/mail-account/mail-account.schema'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const ADMIN_PATH = '/api/mail/admin/accounts'

export const getAdminMailAccounts = (query: AdminMailAccountListQuery, request: HubRequest = fetchHub) =>
    request(ADMIN_PATH, adminMailAccountListApiSchema, query)

export const getAdminMailAccount = (id: number, request: HubRequest = fetchHub) => request(`${ADMIN_PATH}/${id}`, adminMailAccountApiSchema)

export const setMailAccountActivity = ({ id, isActive }: { id: number; isActive: boolean }) =>
    clientFetch(createHubUrl(`${ADMIN_PATH}/${id}`), mailAccountActivityApiSchema, { method: 'PATCH', body: { isActive } })

export const startMailSync = (id: number) => clientFetch(createHubUrl(`${ADMIN_PATH}/${id}/sync`), mailSyncStartApiSchema, { method: 'POST' })
