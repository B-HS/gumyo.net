import {
    type AdminMailAccountListQuery,
    adminMailAccountApiSchema,
    adminMailAccountListApiSchema,
    createdMailAccountApiSchema,
    deletedMailAccountApiSchema,
    type MailAccountChanges,
    type MailConnectionChanges,
    mailAccountActivityApiSchema,
    mailConnectionTestApiSchema,
    mailFolderListApiSchema,
    mailProviderListApiSchema,
    mailSyncStartApiSchema,
    type NewMailAccount,
    ownMailAccountApiSchema,
    ownMailAccountListApiSchema,
    updatedMailAccountApiSchema,
} from '@entities/gumyo/mail-account/mail-account.schema'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const ADMIN_PATH = '/api/mail/admin/accounts'
const OWN_PATH = '/api/mail/accounts'

export const getAdminMailAccounts = (query: AdminMailAccountListQuery, request: HubRequest = fetchHub) =>
    request(ADMIN_PATH, adminMailAccountListApiSchema, query)

export const getAdminMailAccount = (id: number, request: HubRequest = fetchHub) => request(`${ADMIN_PATH}/${id}`, adminMailAccountApiSchema)

export const getOwnMailAccounts = (request: HubRequest = fetchHub) => request(OWN_PATH, ownMailAccountListApiSchema)

export const getOwnMailAccount = (id: number, request: HubRequest = fetchHub) => request(`${OWN_PATH}/${id}`, ownMailAccountApiSchema)

export const getMailFolders = (accountId: number, request: HubRequest = fetchHub) =>
    request('/api/mail/folders', mailFolderListApiSchema, { accountId })

export const getMailProviders = (request: HubRequest = fetchHub) => request('/api/mail/providers', mailProviderListApiSchema)

export const setMailAccountActivity = ({ id, isActive }: { id: number; isActive: boolean }) =>
    clientFetch(createHubUrl(`${ADMIN_PATH}/${id}`), mailAccountActivityApiSchema, { method: 'PATCH', body: { isActive } })

export const startMailSync = (id: number) => clientFetch(createHubUrl(`${ADMIN_PATH}/${id}/sync`), mailSyncStartApiSchema, { method: 'POST' })

export const createMailAccount = (account: NewMailAccount) =>
    clientFetch(createHubUrl(OWN_PATH), createdMailAccountApiSchema, { method: 'POST', body: account })

export const testNewMailAccount = (account: NewMailAccount) =>
    clientFetch(createHubUrl(`${OWN_PATH}/test`), mailConnectionTestApiSchema, { method: 'POST', body: account })

export const testMailAccount = (id: number) => clientFetch(createHubUrl(`${OWN_PATH}/${id}/test`), mailConnectionTestApiSchema, { method: 'POST' })

export const updateMailAccount = ({ id, changes }: { id: number; changes: MailAccountChanges }) =>
    clientFetch(createHubUrl(`${OWN_PATH}/${id}`), updatedMailAccountApiSchema, { method: 'PATCH', body: changes })

export const updateMailConnection = ({ id, changes }: { id: number; changes: MailConnectionChanges }) =>
    clientFetch(createHubUrl(`${OWN_PATH}/${id}/connection`), updatedMailAccountApiSchema, { method: 'PATCH', body: changes })

export const deleteMailAccount = (id: number) => clientFetch(createHubUrl(`${OWN_PATH}/${id}`), deletedMailAccountApiSchema, { method: 'DELETE' })

/** Saves the order of the accounts. The hub refuses it unless every account of the user is named once. */
export const reorderMailAccounts = (accountIds: readonly number[]) =>
    clientFetch(createHubUrl(`${OWN_PATH}/order`), updatedMailAccountApiSchema, { method: 'PUT', body: { accountIds } })
