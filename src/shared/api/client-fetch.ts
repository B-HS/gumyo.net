import type { z } from 'zod'
import { toNetworkError } from '@shared/api/api-error'
import { type ApiRequestInit, createRequestInit } from '@shared/api/create-request-init'
import { createHubUrl, type HubQuery } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'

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

export const clientFetch = async <Schema extends z.ZodType>(url: string, schema: Schema, init: ApiRequestInit = {}) =>
    parseApiResponse(await sendBrowserRequest(url, createRequestInit(init)), schema)

/** Reads the hub from the browser. Query functions take it as the default and get `fetchAsViewer` where the server fills the first screen. */
export const fetchHub: HubRequest = (path, schema, query) => clientFetch(createHubUrl(path, query), schema)
