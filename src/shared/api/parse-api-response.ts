import { z } from 'zod'
import { ApiError, type CommonErrorCode, describeApiError, isApiError, toNetworkError } from '@shared/api/api-error'
import { getUrlPath } from '@shared/api/get-url-path'
import { HTTP_STATUS } from '@shared/constants/http-status'

const ERROR_CODE_BY_STATUS = new Map<number, CommonErrorCode | 'SERVICE_UNAVAILABLE'>([
    [HTTP_STATUS.BAD_REQUEST, 'VALIDATION_ERROR'],
    [HTTP_STATUS.UNAUTHORIZED, 'UNAUTHORIZED'],
    [HTTP_STATUS.FORBIDDEN, 'FORBIDDEN'],
    [HTTP_STATUS.NOT_FOUND, 'NOT_FOUND'],
    [HTTP_STATUS.CONFLICT, 'CONFLICT'],
    [HTTP_STATUS.PAYLOAD_TOO_LARGE, 'PAYLOAD_TOO_LARGE'],
    [HTTP_STATUS.TOO_MANY_REQUESTS, 'RATE_LIMITED'],
    [HTTP_STATUS.BAD_GATEWAY, 'SERVICE_UNAVAILABLE'],
    [HTTP_STATUS.SERVICE_UNAVAILABLE, 'SERVICE_UNAVAILABLE'],
    [HTTP_STATUS.GATEWAY_TIMEOUT, 'SERVICE_UNAVAILABLE'],
])

const COMMON_CODE_BY_HUB_CODE = new Map<string, CommonErrorCode>([['RATE_LIMIT_EXCEEDED', 'RATE_LIMITED']])
const RETRY_LATER_STATUSES: readonly number[] = [HTTP_STATUS.TOO_MANY_REQUESTS, HTTP_STATUS.SERVICE_UNAVAILABLE]

const WHOLE_SECONDS = /^\d+$/

const failureBodySchema = z.object({ success: z.literal(false) })

const errorBodySchema = z.object({
    error: z.looseObject({
        code: z.string().min(1),
        message: z.string().min(1).optional().catch(undefined),
        details: z.record(z.string(), z.unknown()).optional().catch(undefined),
    }),
})

const legacyValidationBodySchema = z.object({ error: z.array(z.unknown()) })

const readText = async (response: Response) => {
    try {
        return await response.text()
    } catch (error) {
        const failure = toNetworkError(error)
        if (!isApiError(failure)) throw failure
        console.error(`[api] ${getUrlPath(response.url)} 응답을 끝까지 받지 못했다: ${describeApiError(failure)}`)
        if (response.ok) throw failure
        return ''
    }
}

/** Reads the whole body as JSON, or as text when it is not JSON. A cut connection is logged, and thrown when the answer was a success. */
export const readApiBody = async (response: Response): Promise<unknown> => {
    const text = await readText(response)
    if (text === '') return undefined

    try {
        return JSON.parse(text)
    } catch {
        return text
    }
}

/** Reads the wait of a 429 or a 503 as `details` of an `ApiError`. */
export const readRetryAfter = ({ status, headers }: Response) => {
    const retryAfter = headers.get('Retry-After')
    return RETRY_LATER_STATUSES.includes(status) && retryAfter !== null && WHOLE_SECONDS.test(retryAfter)
        ? { retryAfterSeconds: Number(retryAfter) }
        : undefined
}

const createResponseError = (body: unknown, response: Response) => {
    const { status } = response
    const retryAfter = readRetryAfter(response)
    const parsed = errorBodySchema.safeParse(body)
    if (parsed.success) {
        const { code, message, details, ...fields } = parsed.data.error
        const mergedDetails = { ...fields, ...details, ...retryAfter }
        return new ApiError(COMMON_CODE_BY_HUB_CODE.get(code) ?? code, message, {
            status,
            details: Object.keys(mergedDetails).length > 0 ? mergedDetails : undefined,
        })
    }

    const code = legacyValidationBodySchema.safeParse(body).success ? 'VALIDATION_ERROR' : (ERROR_CODE_BY_STATUS.get(status) ?? 'INVALID_RESPONSE')
    return new ApiError(code, undefined, { status, details: retryAfter })
}

/** Checks a body from `readApiBody`. Use it when one answer is read by several callers, and `parseApiResponse` otherwise. */
export const parseApiBody = <Schema extends z.ZodType>(response: Response, body: unknown, schema: Schema) => {
    if (!response.ok || failureBodySchema.safeParse(body).success) throw createResponseError(body, response)

    const parsed = schema.safeParse(body)
    if (parsed.success) return parsed.data

    console.error(`[api] ${getUrlPath(response.url)} 응답이 계약과 다르다\n${z.prettifyError(parsed.error)}`)
    throw new ApiError('INVALID_RESPONSE')
}

/**
 * Reads a response body and checks it against a schema of the whole body, not only its `data`. Failures are thrown as `ApiError` with the HTTP status.
 * @param response - response from the hub or from our own routes
 * @param schema - `createApiDataSchema` or `createApiPageSchema` for enveloped bodies, `z.void()` for an empty body
 */
export const parseApiResponse = async <Schema extends z.ZodType>(response: Response, schema: Schema) =>
    parseApiBody(response, await readApiBody(response), schema)
