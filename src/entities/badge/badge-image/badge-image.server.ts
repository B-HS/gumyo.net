import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { describeInvalidImage } from '@entities/badge/badge-image/describe-invalid-image'
import { requestPerVisitor } from '@shared/api/hub-server-fetch'
import { HTTP_STATUS } from '@shared/constants/http-status'

const IMAGE_PATH = '/api/image'
const TIMEOUT_MS = 20_000
const RETRY_AFTER_SECONDS = 60
const NOT_MODIFIED = 304
const FORWARDED_HEADERS = ['Content-Type', 'Cache-Control', 'CDN-Cache-Control', 'ETag', 'X-Cache', 'Content-Security-Policy'] as const
const PICTURE_STATUSES: readonly number[] = [HTTP_STATUS.OK, NOT_MODIFIED]

const pickHeaders = (headers: Headers) =>
    FORWARDED_HEADERS.flatMap((name): [string, string][] => {
        const value = headers.get(name)

        return value === null ? [] : [[name, value]]
    })

const createErrorResponse = (status: number, body: object, headers: Record<string, string> = {}) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

const createFailureResponse = (status: number, message: string) => createErrorResponse(status, { error: 'Image generation failed', message })

const createUnavailableResponse = () => createFailureResponse(HTTP_STATUS.SERVICE_UNAVAILABLE, 'The image server is not available')

const requestImage = async (request: Request, query: string) => {
    const etag = request.headers.get('If-None-Match')

    try {
        return await requestPerVisitor(`${IMAGE_PATH}?${query}`, {
            headers: { Accept: 'image/*', ...(etag !== null && { 'If-None-Match': etag }) },
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)]),
        })
    } catch (error) {
        unstable_rethrow(error)
        if (!request.signal.aborted) console.error('[badge] hub 에서 그림을 받지 못했다', error)
        return null
    }
}

/**
 * Draws a badge with the hub and answers in the format of the former badge server.
 * @param request - the request of the visitor
 * @param query - the query for the hub, without the question mark
 */
export const respondWithBadgeImage = async (request: Request, query: string) => {
    const response = await requestImage(request, query)
    if (response === null) return createUnavailableResponse()

    const { status, headers, body } = response
    if (PICTURE_STATUSES.includes(status)) return new Response(body, { status, headers: pickHeaders(headers) })

    await body?.cancel()
    if (status === HTTP_STATUS.BAD_REQUEST) {
        return createErrorResponse(status, { error: 'Invalid parameter', details: describeInvalidImage(query) })
    }
    if (status === HTTP_STATUS.TOO_MANY_REQUESTS) {
        return createErrorResponse(status, { error: 'Too many requests' }, { 'Retry-After': String(RETRY_AFTER_SECONDS) })
    }

    console.error('[badge] hub 가 그림을 만들지 못했다', status)
    if (status > HTTP_STATUS.INTERNAL_SERVER_ERROR) return createUnavailableResponse()

    return createFailureResponse(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'The image could not be drawn')
}
