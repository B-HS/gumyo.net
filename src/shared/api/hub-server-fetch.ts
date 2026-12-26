import 'server-only'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import type { z } from 'zod'
import { toNetworkError } from '@shared/api/api-error'
import { type ApiRequestInit, createRequestInit } from '@shared/api/create-request-init'
import { HUB_SESSION_COOKIE_NAME, pickLoginCookies, type SessionCookieName } from '@shared/api/hub-cookie'
import { createServerHubUrl, type HubQuery } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { HTTP_STATUS } from '@shared/constants/http-status'

type PublicFetchOptions = { tags: readonly string[]; revalidate?: number; query?: HubQuery; isPerVisitor?: boolean }
type HubRequestInit = ApiRequestInit & { query?: HubQuery }
type ViewerOptions = { sessionCookieName?: SessionCookieName }

const DEFAULT_REVALIDATE_SECONDS = 300
const FORWARDED_FOR_HEADER = 'X-Forwarded-For'

const sendHubRequest = async (url: string, init: RequestInit) => {
    try {
        return await fetch(url, init)
    } catch (error) {
        unstable_rethrow(error)
        throw toNetworkError(error)
    }
}

const parseResponseOrNull = <Schema extends z.ZodType>(response: Response, schema: Schema) =>
    response.status === HTTP_STATUS.NOT_FOUND ? null : parseApiResponse(response, schema)

/** Sends an uncached request to the hub with the visitor address and no login cookies, and returns the response as it is. */
export const requestPerVisitor = async (path: string, { query, ...init }: HubRequestInit) => {
    const requestInit = createRequestInit(init)
    const forwardedFor = (await headers()).get(FORWARDED_FOR_HEADER)
    if (forwardedFor !== null) requestInit.headers.set(FORWARDED_FOR_HEADER, forwardedFor)

    return sendHubRequest(createServerHubUrl(path, query), { ...requestInit, cache: 'no-store' })
}

const requestPublic = (path: string, { tags, revalidate = DEFAULT_REVALIDATE_SECONDS, query, isPerVisitor = false }: PublicFetchOptions) =>
    isPerVisitor
        ? requestPerVisitor(path, { query })
        : sendHubRequest(createServerHubUrl(path, query), { ...createRequestInit(), next: { revalidate, tags: [...tags] } })

/**
 * Reads public data from the hub without login cookies, so every visitor gets the same result, administrators included.
 * @param options - set `isPerVisitor` for reads that the hub limits per visitor, such as post search. They carry the visitor address and are never cached, so `tags` and `revalidate` have no effect.
 */
export const fetchPublic = async <Schema extends z.ZodType>(path: string, schema: Schema, options: PublicFetchOptions) =>
    parseApiResponse(await requestPublic(path, options), schema)

export const fetchPublicOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema, options: PublicFetchOptions) =>
    parseResponseOrNull(await requestPublic(path, options), schema)

/**
 * Sends an uncached request to the hub as the current visitor, with only the login cookies and the visitor address.
 * The hub may answer an administrator with drafts and hidden items, so read public data with `fetchPublic` instead.
 * @param init - `sessionCookieName` picks the login cookies of a site with its own accounts. The default is the hub login.
 */
export const requestAsViewer = async (
    path: string,
    { sessionCookieName = HUB_SESSION_COOKIE_NAME, ...init }: HubRequestInit & ViewerOptions = {},
) => {
    const requestHeaders = new Headers(init.headers)
    const cookieHeader = pickLoginCookies((await headers()).get('Cookie'), sessionCookieName).join('; ')
    if (cookieHeader !== '') requestHeaders.set('Cookie', cookieHeader)

    return requestPerVisitor(path, { ...init, headers: requestHeaders })
}

export const fetchAsViewer = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery, options?: ViewerOptions) =>
    parseApiResponse(await requestAsViewer(path, { query, ...options }), schema)

export const fetchAsViewerOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery, options?: ViewerOptions) =>
    parseResponseOrNull(await requestAsViewer(path, { query, ...options }), schema)
