import { z } from 'zod'
import { createMailboxUrl } from '@entities/mailbox/mailbox-request'
import { mailboxAccountSchema, mailboxFolderSchema } from '@entities/mailbox/mailbox.schema'
import {
    type LinkedGmailAccount,
    type MailboxAccountChanges,
    mailboxAccountCreatedSchema,
    mailboxAccountDetailSchema,
    type MailboxConnectionChanges,
    mailboxConnectionTestSchema,
    mailboxProviderOptionSchema,
    type NewMailboxAccount,
} from '@entities/mailbox/mailbox-connection.schema'
import { createApiDataSchema, deletedApiSchema, updatedApiSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'

const ACCOUNTS_PATH = '/api/mail/accounts'

const accountListApiSchema = createApiDataSchema(z.array(mailboxAccountSchema))
const accountApiSchema = createApiDataSchema(mailboxAccountDetailSchema)
const folderListApiSchema = createApiDataSchema(z.array(mailboxFolderSchema))
const providerListApiSchema = createApiDataSchema(z.array(mailboxProviderOptionSchema))
const createdApiSchema = createApiDataSchema(mailboxAccountCreatedSchema)
const testApiSchema = createApiDataSchema(mailboxConnectionTestSchema)

/** Reads the mail accounts of the user in the order that the user chose. */
export const getMailboxAccounts = (request: HubRequest = fetchHub) => request(ACCOUNTS_PATH, accountListApiSchema)

export const getMailboxAccount = (id: number, request: HubRequest = fetchHub) => request(`${ACCOUNTS_PATH}/${id}`, accountApiSchema)

export const getMailboxFolders = (accountId: number, request: HubRequest = fetchHub) =>
    request('/api/mail/folders', folderListApiSchema, { accountId })

/** Reads the mail services with their servers, and whether the hub is set up for each. */
export const getMailboxProviders = (request: HubRequest = fetchHub) => request('/api/mail/providers', providerListApiSchema)

export const createMailboxAccount = (account: NewMailboxAccount | LinkedGmailAccount) =>
    clientFetch(createMailboxUrl('/accounts'), createdApiSchema, { method: 'POST', body: account })

/** Tries the servers with values that are not saved yet. A refused sign-in resolves with `success: false`. */
export const testNewMailboxAccount = (account: NewMailboxAccount) =>
    clientFetch(createMailboxUrl('/accounts/test'), testApiSchema, { method: 'POST', body: account })

/** Tries the servers with what is saved. A refused sign-in resolves with `success: false`. */
export const testMailboxAccount = (id: number) => clientFetch(createMailboxUrl(`/accounts/${id}/test`), testApiSchema, { method: 'POST' })

export const updateMailboxAccount = ({ id, changes }: { id: number; changes: MailboxAccountChanges }) =>
    clientFetch(createMailboxUrl(`/accounts/${id}`), updatedApiSchema, { method: 'PATCH', body: changes })

export const updateMailboxConnection = ({ id, changes }: { id: number; changes: MailboxConnectionChanges }) =>
    clientFetch(createMailboxUrl(`/accounts/${id}/connection`), updatedApiSchema, { method: 'PATCH', body: changes })

export const deleteMailboxAccount = (id: number) => clientFetch(createMailboxUrl(`/accounts/${id}`), deletedApiSchema, { method: 'DELETE' })

/** Saves the order of the accounts. The hub refuses it unless every account of the user is named once. */
export const reorderMailboxAccounts = (accountIds: readonly number[]) =>
    clientFetch(createMailboxUrl('/accounts/order'), updatedApiSchema, { method: 'PUT', body: { accountIds } })
