import 'server-only'
import { createHash } from 'node:crypto'
import { unstable_rethrow } from 'next/navigation'
import { checkDeveloperApiRateLimit, type DeveloperApiRate } from '@entities/trip/developer-api/rate-limit'
import { type AuthenticatedDeveloperToken, requireDeveloperApiRequest } from '@entities/trip/developer-api/token'
import { createErrorBody, createSuccessBody } from '@shared/api/api-envelope'
import { ApiError, type ApiErrorDetails, getServerMessage, isApiError, toApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { readJsonBody } from '@shared/server/read-json-body'
import { API_PAGE_SIZE_DEFAULT, API_PAGE_SIZE_MAX } from '@shared/trip/constants/developer-api'
import { ERROR_MESSAGE } from '@shared/trip/constants/error-message'

export const API_REQUEST_BODY_MAX_BYTES = 1024 * 1024
const API_PAGE_MAX = 1_000_000
const IDEMPOTENCY_KEY_MAX_LENGTH = 255
const MESSAGE_BY_CODE: Readonly<Record<string, string>> = ERROR_MESSAGE

const responseMeta = Symbol('developer-api-response')

type DeveloperApiResult<T> = { [responseMeta]: true; data: T; status: number; headers?: Record<string, string> }

export type DeveloperApiContext = { auth: AuthenticatedDeveloperToken; rate: DeveloperApiRate }

/** Wraps the data of a handler that needs its own status or headers. */
export const developerApiResponse = <T>(
    data: T,
    { status = HTTP_STATUS.OK, headers }: { status?: number; headers?: Record<string, string> } = {},
): DeveloperApiResult<T> => ({ [responseMeta]: true, data, status, headers })

const isDeveloperApiResult = (value: unknown): value is DeveloperApiResult<unknown> =>
    typeof value === 'object' && value !== null && responseMeta in value

export const rateHeaders = ({ limit, remaining, reset }: DeveloperApiRate) => ({
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(remaining),
    'X-RateLimit-Reset': String(reset),
})

const createRateLimitedHeaders = ({ limit, reset, retryAfter }: ApiErrorDetails = {}) => {
    if (typeof limit !== 'number' || typeof reset !== 'number') return undefined
    return { ...rateHeaders({ limit, remaining: 0, reset }), ...(typeof retryAfter === 'number' ? { 'Retry-After': String(retryAfter) } : {}) }
}

/** Checks the token, counts the request and answers in the public API envelope with the rate limit headers. */
export const withDeveloperApi = async <T>(request: Request, handler: (context: DeveloperApiContext) => Promise<T>) => {
    try {
        const auth = await requireDeveloperApiRequest(request)
        const rate = await checkDeveloperApiRateLimit(auth.tokenId, request.method)
        const result = await handler({ auth, rate })
        const { data, status, headers } = isDeveloperApiResult(result) ? result : developerApiResponse(result)
        return Response.json(createSuccessBody(data), { status, headers: { ...rateHeaders(rate), ...headers } })
    } catch (error) {
        unstable_rethrow(error)
        const failure = toApiError(error)
        const { code, status, details } = failure
        const message = getServerMessage(failure) ?? MESSAGE_BY_CODE[code] ?? ERROR_MESSAGE.INTERNAL_ERROR
        return Response.json(createErrorBody(code, message, details), { status, headers: createRateLimitedHeaders(details) })
    }
}

/** Reads a JSON body of up to 1 MiB and keeps the error codes that the public API documents. */
export const parseJson = async (request: Request) => {
    try {
        return await readJsonBody(request, API_REQUEST_BODY_MAX_BYTES)
    } catch (error) {
        if (isApiError(error) && error.code === 'PAYLOAD_TOO_LARGE') throw new ApiError('PAYLOAD_TOO_LARGE', ERROR_MESSAGE.PAYLOAD_TOO_LARGE)
        throw new ApiError('VALIDATION_ERROR', ERROR_MESSAGE.MALFORMED_JSON)
    }
}

const parsePageNumber = (value: string | null, fallback: number, max: number) => {
    if (value === null) return fallback

    const parsed = parsePositiveInt(value)
    if (parsed === null || parsed > max) throw new ApiError('VALIDATION_ERROR', 'error.invalidPagination')
    return parsed
}

export const parsePage = (request: Request) => {
    const { searchParams } = new URL(request.url)
    return {
        page: parsePageNumber(searchParams.get('page'), 1, API_PAGE_MAX),
        pageSize: parsePageNumber(searchParams.get('page_size'), API_PAGE_SIZE_DEFAULT, API_PAGE_SIZE_MAX),
    }
}

export const requireIdempotencyKey = (request: Request) => {
    const key = request.headers.get('idempotency-key')?.trim() ?? ''
    if (key === '' || key.length > IDEMPOTENCY_KEY_MAX_LENGTH) throw new ApiError('VALIDATION_ERROR', 'error.idempotencyKeyRequired')
    return key
}

export const requireConfirmation = (request: Request, expected: 'replace' | 'delete') => {
    if (request.headers.get('x-trip-confirm')?.trim().toLowerCase() !== expected) throw new ApiError('VALIDATION_ERROR', 'error.confirmationRequired')
}

export const etagForRevision = (revision: number) => `"${createHash('sha256').update(`revision:${revision}`).digest('base64url')}"`

export const requireIfMatch = (request: Request, revision: number) => {
    const value = request.headers.get('if-match')
    if (!value) throw new ApiError('PRECONDITION_REQUIRED', 'error.ifMatchRequired')
    if (value !== etagForRevision(revision)) throw new ApiError('PRECONDITION_FAILED', 'error.staleResource')
}
