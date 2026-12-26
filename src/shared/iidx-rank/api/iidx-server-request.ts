import 'server-only'
import type { z } from 'zod'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchAsViewer, fetchAsViewerOrNull, fetchPublic, fetchPublicOrNull } from '@shared/api/hub-server-fetch'
import type { HubQuery } from '@shared/api/hub-url'
import { IIDX_SESSION_COOKIE_NAME } from '@shared/iidx-rank/constants/site'

const HUB_ROOT = '/api/iidx'
const VIEWER_OPTIONS = { sessionCookieName: IIDX_SESSION_COOKIE_NAME } as const
const FRESH_PUBLIC_OPTIONS = { tags: [], isPerVisitor: true }

/** Reads what depends on who is signed in. It is never kept. */
export const fetchIidxAsViewer: HubRequest = (path, schema, query) => fetchAsViewer(`${HUB_ROOT}${path}`, schema, query, VIEWER_OPTIONS)

/** Reads the same as `fetchIidxAsViewer`, and resolves to `null` when the hub answers 404. */
export const fetchIidxAsViewerOrNull = <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery) =>
    fetchAsViewerOrNull(`${HUB_ROOT}${path}`, schema, query, VIEWER_OPTIONS)

/** Reads what a signed-out visitor sees. It is never kept, because writes reach the hub without this app. */
export const fetchIidxPublic: HubRequest = (path, schema, query) => fetchPublic(`${HUB_ROOT}${path}`, schema, { ...FRESH_PUBLIC_OPTIONS, query })

/** Reads the same as `fetchIidxPublic`, and resolves to `null` when the hub answers 404. */
export const fetchIidxPublicOrNull = <Schema extends z.ZodType>(path: string, schema: Schema) =>
    fetchPublicOrNull(`${HUB_ROOT}${path}`, schema, FRESH_PUBLIC_OPTIONS)

/**
 * Reads what is the same for everybody and keeps it.
 * @param options - `revalidate` in seconds. Every value in `query` is a part of the key.
 */
export const fetchIidxKept = <Schema extends z.ZodType>(
    path: string,
    schema: Schema,
    { revalidate, query }: { revalidate: number; query?: HubQuery },
) => fetchPublic(`${HUB_ROOT}${path}`, schema, { tags: [], revalidate, query })
