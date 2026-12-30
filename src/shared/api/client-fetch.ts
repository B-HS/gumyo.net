import type { z } from 'zod'
import { toNetworkError } from '@shared/api/api-error'
import { type ApiRequestInit, createRequestInit } from '@shared/api/create-request-init'
import { createHubUrl, type HubQuery } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'

type ClientRequestInit = ApiRequestInit & { timeoutMs?: number }

/** For requests that should give up, unless they send or read something large. */
export const REQUEST_TIMEOUT_MS = 30_000

/** Reads one hub path and checks the whole body. `fetchHub` and `fetchAsViewer` have this shape. */
export type HubRequest = <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery) => Promise<z.output<Schema>>

/**
 * Sends a request with cookies. A failed connection throws `ApiError('NETWORK')` and a cancelled request throws its `AbortError`.
 * @param url - absolute hub URL from `createHubUrl`, or a path on the current site
 */
export const sendBrowserRequest = async (url: string, init: RequestInit = {}) => {
    try {
        return await fetch(url, { ...init, credentials: 'include' })
    } catch (error) {
        throw toNetworkError(error)
    }
}

const createSignal = (signal: AbortSignal | undefined, timeoutMs: number | undefined) => {
    if (timeoutMs === undefined) return signal
    const timeout = AbortSignal.timeout(timeoutMs)
    return signal === undefined ? timeout : AbortSignal.any([signal, timeout])
}

/** Without `timeoutMs` a request waits as long as the browser does. */
export const clientFetch = async <Schema extends z.ZodType>(url: string, schema: Schema, { timeoutMs, signal, ...init }: ClientRequestInit = {}) =>
    parseApiResponse(await sendBrowserRequest(url, createRequestInit({ ...init, signal: createSignal(signal, timeoutMs) })), schema)

/** Reads the hub from the browser. Query functions take it as the default and get `fetchAsViewer` where the server fills the first screen. */
export const fetchHub: HubRequest = (path, schema, query) => clientFetch(createHubUrl(path, query), schema)
