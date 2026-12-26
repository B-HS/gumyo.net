import 'server-only'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { cache } from 'react'
import type { z } from 'zod'
import { type ApiError, describeApiError, isApiError, toNetworkError } from '@shared/api/api-error'
import { type ApiRequestInit, createRequestInit } from '@shared/api/create-request-init'
import { HUB_SESSION_COOKIE_NAME, pickLoginCookies, type SessionCookieName } from '@shared/api/hub-cookie'
import { getUrlPath } from '@shared/api/get-url-path'
import { createServerHubUrl, type HubQuery } from '@shared/api/hub-url'
import { parseApiBody, readApiBody } from '@shared/api/parse-api-response'
import { HTTP_STATUS } from '@shared/constants/http-status'

type TimeoutOptions = { timeoutMs?: number }
type PublicFetchOptions = TimeoutOptions & { tags: readonly string[]; revalidate?: number; query?: HubQuery; isPerVisitor?: boolean }
type HubRequestInit = ApiRequestInit & TimeoutOptions & { query?: HubQuery }
type ViewerOptions = TimeoutOptions & Pick<ApiRequestInit, 'headers'> & { sessionCookieName?: SessionCookieName }
type HubFetchInit = ReturnType<typeof createRequestInit> & TimeoutOptions & Pick<RequestInit, 'cache' | 'next'>
type HubAnswer = { response: Response; body: unknown }

const DEFAULT_REVALIDATE_SECONDS = 300
const READ_TIMEOUT_MS = 20_000
const WRITE_TIMEOUT_MS = 45_000
const FORWARDED_FOR_HEADER = 'X-Forwarded-For'

const lostReadsByRequest = new WeakMap<object, Map<string, ApiError>>()

const createTimeoutSignal = ({ method, signal, timeoutMs = method === 'GET' ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS }: HubFetchInit) => {
    const timeout = AbortSignal.timeout(timeoutMs)
    return signal === undefined ? timeout : AbortSignal.any([signal, timeout])
}

const sendHubRequest = async (path: string, query: HubQuery | undefined, init: HubFetchInit) => {
    const { timeoutMs: _timeoutMs, ...requestInit } = init
    const url = createServerHubUrl(path, query)

    try {
        return await fetch(url, { ...requestInit, signal: createTimeoutSignal(init) })
    } catch (error) {
        unstable_rethrow(error)
        const failure = toNetworkError(error)
        if (isApiError(failure)) console.error(`[hub] ${init.method} ${getUrlPath(url)} 의 답을 받지 못했다: ${describeApiError(failure)}`)
        throw failure
    }
}

const getReadsOfRender = cache(() => new Map<string, Promise<HubAnswer>>())

const receiveAnswer = async (path: string, query: HubQuery | undefined, init: HubFetchInit) => {
    const response = await sendHubRequest(path, query, init)
    return { response, body: await readApiBody(response) }
}

const createReadKey = (path: string, query: HubQuery | undefined, { headers: requestHeaders, next }: HubFetchInit) =>
    JSON.stringify([createServerHubUrl(path, query), [...requestHeaders], next])

/** React shares equal `fetch` calls of one render only when they have no signal. The time limit needs one, so equal reads are shared here. */
const readHub = (path: string, query: HubQuery | undefined, init: HubFetchInit) => {
    const reads = getReadsOfRender()
    const key = createReadKey(path, query, init)
    const answer = reads.get(key) ?? receiveAnswer(path, query, init)
    reads.set(key, answer)
    return answer
}

const getLostReads = (request: object) => {
    const lostReads = lostReadsByRequest.get(request) ?? new Map<string, ApiError>()
    lostReadsByRequest.set(request, lostReads)
    return lostReads
}

/**
 * Reads the hub for one visitor. When a page fails, Next draws the error screen as another render of the same request and reads the metadata again.
 * A read that got no answer fails at once there, so the visitor waits for the time limit only once.
 */
const readHubPerRequest = async (path: string, query: HubQuery | undefined, init: HubFetchInit) => {
    const lostReads = getLostReads(await headers())
    const key = createReadKey(path, query, init)
    const lostRead = lostReads.get(key)
    if (lostRead !== undefined) throw lostRead

    try {
        return await readHub(path, query, init)
    } catch (error) {
        if (isApiError(error)) lostReads.set(key, error)
        throw error
    }
}

const parseAnswer = <Schema extends z.ZodType>({ response, body }: HubAnswer, schema: Schema) => parseApiBody(response, body, schema)

const parseAnswerOrNull = <Schema extends z.ZodType>(answer: HubAnswer, schema: Schema) =>
    answer.response.status === HTTP_STATUS.NOT_FOUND ? null : parseAnswer(answer, schema)

const createVisitorInit = async ({ timeoutMs, ...init }: ApiRequestInit & TimeoutOptions): Promise<HubFetchInit> => {
    const requestInit = createRequestInit(init)
    const forwardedFor = (await headers()).get(FORWARDED_FOR_HEADER)
    if (forwardedFor !== null) requestInit.headers.set(FORWARDED_FOR_HEADER, forwardedFor)

    return { ...requestInit, timeoutMs, cache: 'no-store' }
}

const createViewerInit = async ({ sessionCookieName = HUB_SESSION_COOKIE_NAME, ...init }: ApiRequestInit & ViewerOptions) => {
    const requestHeaders = new Headers(init.headers)
    const cookieHeader = pickLoginCookies((await headers()).get('Cookie'), sessionCookieName).join('; ')
    if (cookieHeader !== '') requestHeaders.set('Cookie', cookieHeader)

    return createVisitorInit({ ...init, headers: requestHeaders })
}

/**
 * Sends an uncached request to the hub with the visitor address and no login cookies, and returns the response as it is.
 * @param init - `timeoutMs` limits the whole answer. The default is 20 seconds for a read and 45 seconds for a change
 */
export const requestPerVisitor = async (path: string, { query, ...init }: HubRequestInit) =>
    sendHubRequest(path, query, await createVisitorInit(init))

const readPublic = async (
    path: string,
    { tags, revalidate = DEFAULT_REVALIDATE_SECONDS, query, isPerVisitor = false, timeoutMs }: PublicFetchOptions,
) =>
    isPerVisitor
        ? readHubPerRequest(path, query, await createVisitorInit({ timeoutMs }))
        : readHub(path, query, { ...createRequestInit(), timeoutMs, next: { revalidate, tags: [...tags] } })

/**
 * Reads public data from the hub without login cookies, so every visitor gets the same result, administrators included.
 * The whole answer has to arrive within 20 seconds unless `timeoutMs` says otherwise.
 * @param options - set `isPerVisitor` for reads that the hub limits per visitor, such as post search. They carry the visitor address and are never cached, so `tags` and `revalidate` have no effect.
 */
export const fetchPublic = async <Schema extends z.ZodType>(path: string, schema: Schema, options: PublicFetchOptions) =>
    parseAnswer(await readPublic(path, options), schema)

export const fetchPublicOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema, options: PublicFetchOptions) =>
    parseAnswerOrNull(await readPublic(path, options), schema)

/**
 * Sends an uncached request to the hub as the current visitor, with only the login cookies and the visitor address.
 * The hub may answer an administrator with drafts and hidden items, so read public data with `fetchPublic` instead.
 * A change that ran into the time limit may have been carried out, so it is never sent again from here.
 * @param init - `sessionCookieName` picks the login cookies of a site with its own accounts. The default is the hub login. `timeoutMs` is that of `requestPerVisitor`
 */
export const requestAsViewer = async (path: string, { query, ...init }: HubRequestInit & ViewerOptions = {}) =>
    sendHubRequest(path, query, await createViewerInit(init))

export const fetchAsViewer = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery, options?: ViewerOptions) =>
    parseAnswer(await readHubPerRequest(path, query, await createViewerInit({ ...options })), schema)

export const fetchAsViewerOrNull = async <Schema extends z.ZodType>(path: string, schema: Schema, query?: HubQuery, options?: ViewerOptions) =>
    parseAnswerOrNull(await readHubPerRequest(path, query, await createViewerInit({ ...options })), schema)
