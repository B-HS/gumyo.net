import type { z } from 'zod'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import { isApiError } from '@shared/api/api-error'
import { clientFetch } from '@shared/api/client-fetch'
import type { ApiRequestInit } from '@shared/api/create-request-init'
import { createHubUrl, type HubQuery } from '@shared/api/hub-url'
import { HTTP_STATUS } from '@shared/constants/http-status'

type MailboxRequestInit = Omit<ApiRequestInit, 'headers'> & { query?: HubQuery }

const MAILBOX_PATH = '/api/mail'
const REQUEST_TIMEOUT_MS = 30_000
const QUERY_RETRY_LIMIT = 3
const SESSION_REQUIRED_CODE = 'UNAUTHORIZED'

export const createMailboxUrl = (path: string, query?: HubQuery) => createHubUrl(`${MAILBOX_PATH}${path}`, query)

const sendMailboxRequest = async <Schema extends z.ZodType>(
    path: string,
    schema: Schema,
    { query, signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS), ...init }: MailboxRequestInit = {},
) => clientFetch(createMailboxUrl(path, query), schema, { ...init, signal })

/**
 * Sends a request to the mail API and returns the `data` of the answer. It gives up after 30 seconds unless a `signal` is passed.
 * @param path - path below `/api/mail`, such as `/accounts`
 * @param dataSchema - schema of `data` alone, without the envelope
 */
export const requestMailbox = async <Data extends z.ZodType>(path: string, dataSchema: Data, init?: MailboxRequestInit) =>
    sendMailboxRequest(path, createApiDataSchema(dataSchema), init)

/**
 * Reads one page of a mail list as `{ data, pagination }`.
 * @param path - path below `/api/mail`, such as `/messages`
 * @param itemSchema - schema of one item
 */
export const requestMailboxPage = async <Item extends z.ZodType>(path: string, itemSchema: Item, query?: HubQuery) =>
    sendMailboxRequest(path, createApiPageSchema(itemSchema), { query })

export const isMailboxSessionExpired = (error: unknown) =>
    isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED && error.code === SESSION_REQUIRED_CODE

/** Options for every mailbox query. Reading a message marks it as read on the hub, so returning to the window must not read it again. */
export const MAILBOX_QUERY_DEFAULTS = {
    refetchOnWindowFocus: false,
    retry: (failureCount: number, error: unknown) => !isMailboxSessionExpired(error) && failureCount < QUERY_RETRY_LIMIT,
} as const
