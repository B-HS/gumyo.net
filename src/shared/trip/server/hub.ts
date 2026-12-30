import 'server-only'
import type { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { ApiRequestInit } from '@shared/api/create-request-init'
import { fetchAsViewer, fetchAsViewerOrNull, fetchPublic, fetchPublicOrNull, requestAsViewer } from '@shared/api/hub-server-fetch'
import type { HubQuery } from '@shared/api/hub-url'

const TRIP_API_PATH = '/api/trip'
/** How long a page waits for one answer of the hub. */
export const READ_TIMEOUT_MS = 10_000

const toTripApiPath = (path: string) => `${TRIP_API_PATH}${path}`

const VIEWER_READ = { timeoutMs: READ_TIMEOUT_MS }
const PUBLIC_READ = { ...VIEWER_READ, tags: [], isPerVisitor: true }

/** Sends a change to the trip API of the hub as the current visitor and returns the response as it is. */
export const requestTripChange = (path: string, init: Pick<ApiRequestInit, 'method' | 'body'> & { timeoutMs?: number }) =>
    requestAsViewer(toTripApiPath(path), init)

/** Reads the `data` of a trip API as the current visitor. It is never cached. A hub that does not answer in time counts as a failed connection. */
export const readTripAsViewer = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery) =>
    fetchAsViewer(toTripApiPath(path), createApiDataSchema(schema), query, VIEWER_READ)

/** Works like `readTripAsViewer`, but resolves to `null` for a 404. Other failures are still thrown. */
export const readTripAsViewerOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema) =>
    fetchAsViewerOrNull(toTripApiPath(path), createApiDataSchema(schema), undefined, VIEWER_READ)

/** Reads what everybody may see, without login cookies and without a cache, so a trip that is no longer public is gone at once. */
export const readPublicTripApi = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery) =>
    fetchPublic(toTripApiPath(path), createApiDataSchema(schema), { ...PUBLIC_READ, query })

export const readPublicTripApiOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema) =>
    fetchPublicOrNull(toTripApiPath(path), createApiDataSchema(schema), PUBLIC_READ)

/** Reads public data for search engines, which may be as old as `revalidate` seconds. */
export const readCachedTripApi = async <Schema extends z.ZodType>(path: string, schema: Schema, options: { revalidate: number; query?: HubQuery }) =>
    fetchPublic(toTripApiPath(path), createApiDataSchema(schema), { tags: [], ...options })
