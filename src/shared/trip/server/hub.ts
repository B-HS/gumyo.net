import 'server-only'
import type { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { ApiRequestInit } from '@shared/api/create-request-init'
import { fetchPublic, requestAsViewer, requestPerVisitor } from '@shared/api/hub-server-fetch'
import type { HubQuery } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { HTTP_STATUS } from '@shared/constants/http-status'

const TRIP_API_PATH = '/api/trip'
/** How long a page waits for one answer of the hub. */
export const READ_TIMEOUT_MS = 10_000

const toTripApiPath = (path: string) => `${TRIP_API_PATH}${path}`

const createReadInit = (query?: HubQuery) => ({ query, signal: AbortSignal.timeout(READ_TIMEOUT_MS) })

const parseOrNull = async <Schema extends z.ZodType>(response: Response, schema: Schema) =>
    response.status === HTTP_STATUS.NOT_FOUND ? null : parseApiResponse(response, createApiDataSchema(schema))

/** Sends a change to the trip API of the hub as the current visitor and returns the response as it is. */
export const requestTripChange = (path: string, init: Pick<ApiRequestInit, 'method' | 'body' | 'signal'>) =>
    requestAsViewer(toTripApiPath(path), init)

/** Reads the `data` of a trip API as the current visitor. It is never cached. A hub that does not answer in time counts as a failed connection. */
export const readTripAsViewer = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery) =>
    parseApiResponse(await requestAsViewer(toTripApiPath(path), createReadInit(query)), createApiDataSchema(schema))

/** Works like `readTripAsViewer`, but resolves to `null` for a 404. Other failures are still thrown. */
export const readTripAsViewerOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema) =>
    parseOrNull(await requestAsViewer(toTripApiPath(path), createReadInit()), schema)

/** Reads what everybody may see, without login cookies and without a cache, so a trip that is no longer public is gone at once. */
export const readPublicTripApi = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery) =>
    parseApiResponse(await requestPerVisitor(toTripApiPath(path), createReadInit(query)), createApiDataSchema(schema))

export const readPublicTripApiOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema) =>
    parseOrNull(await requestPerVisitor(toTripApiPath(path), createReadInit()), schema)

/** Reads public data for search engines, which may be as old as `revalidate` seconds. */
export const readCachedTripApi = async <Schema extends z.ZodType>(path: string, schema: Schema, options: { revalidate: number; query?: HubQuery }) =>
    fetchPublic(toTripApiPath(path), createApiDataSchema(schema), { tags: [], ...options })
