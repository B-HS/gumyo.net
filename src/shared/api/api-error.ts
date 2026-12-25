import { z } from 'zod'
import { HTTP_STATUS } from '@shared/constants/http-status'

export const COMMON_ERROR_STATUS = {
    VALIDATION_ERROR: HTTP_STATUS.BAD_REQUEST,
    MALFORMED_JSON: HTTP_STATUS.BAD_REQUEST,
    UNAUTHORIZED: HTTP_STATUS.UNAUTHORIZED,
    FORBIDDEN: HTTP_STATUS.FORBIDDEN,
    NOT_FOUND: HTTP_STATUS.NOT_FOUND,
    CONFLICT: HTTP_STATUS.CONFLICT,
    PRECONDITION_FAILED: HTTP_STATUS.PRECONDITION_FAILED,
    PAYLOAD_TOO_LARGE: HTTP_STATUS.PAYLOAD_TOO_LARGE,
    PRECONDITION_REQUIRED: HTTP_STATUS.PRECONDITION_REQUIRED,
    RATE_LIMITED: HTTP_STATUS.TOO_MANY_REQUESTS,
    INTERNAL_ERROR: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    INVALID_RESPONSE: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    NETWORK: HTTP_STATUS.NETWORK_FAILURE,
} as const satisfies Record<string, number>

export type CommonErrorCode = keyof typeof COMMON_ERROR_STATUS

export type ApiErrorDetails = Record<string, unknown>

const STATUS_BY_CODE = new Map<string, number>(Object.entries(COMMON_ERROR_STATUS))
const ABORT_ERROR_NAME = 'AbortError'
const STACK_FRAME_PATTERN = /^\s*at /

/** Korean sentences for the failures that every screen words in the same way. Spread them into the `messageByCode` of `getErrorMessage`. */
export const COMMON_ERROR_MESSAGE = {
    NETWORK: '네트워크에 연결할 수 없습니다.',
    UNAUTHORIZED: '로그인이 끊겼습니다. 다시 로그인하세요.',
} as const satisfies Partial<Record<CommonErrorCode, string>>

export class ApiError extends Error {
    readonly code: string
    readonly status: number
    readonly details?: ApiErrorDetails

    /**
     * Creates an error that carries an API failure code. The message defaults to the code, so callers can tell that no text was given.
     * @param code - failure code sent by the hub, by our own routes, or listed in `COMMON_ERROR_STATUS`
     * @param message - text sent by the server
     * @param options - `status` defaults to the entry in `COMMON_ERROR_STATUS`, or 500 for an unlisted code
     */
    constructor(code: string, message: string = code, { status, details }: { status?: number; details?: ApiErrorDetails } = {}) {
        super(message)
        this.name = 'ApiError'
        this.code = code
        this.status = status ?? STATUS_BY_CODE.get(code) ?? HTTP_STATUS.INTERNAL_SERVER_ERROR
        this.details = details
    }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError

/** Whether a request with this status may have been carried out although its answer says or shows that it failed. */
export const isUnconfirmedStatus = (status: number) => status === HTTP_STATUS.NETWORK_FAILURE || status >= HTTP_STATUS.INTERNAL_SERVER_ERROR

/** Returns the text that came with the error, or `null` when it carries only a code, which must not be shown to a visitor. */
export const getServerMessage = ({ code, message }: ApiError) => (message === code ? null : message)

/**
 * Picks the sentence for a failed request: the one for its code, then the text sent by the server, then `fallback`. The code itself is never shown.
 * @param error - the value that the request rejected with
 * @param messageByCode - sentences of the caller, which can spread `COMMON_ERROR_MESSAGE`
 */
export const getErrorMessage = (error: unknown, messageByCode: Readonly<Record<string, string>>, fallback: string) => {
    if (!isApiError(error)) return fallback
    return new Map(Object.entries(messageByCode)).get(error.code) ?? getServerMessage(error) ?? fallback
}

/**
 * Turns a rejected `fetch` or body read into a `NETWORK` error. A cancelled request keeps its `AbortError`.
 * @param error - the value that `fetch` or the body reader rejected with
 */
export const toNetworkError = (error: unknown) => (error instanceof Error && error.name === ABORT_ERROR_NAME ? error : new ApiError('NETWORK'))

const listCauses = (error: unknown, errors: readonly Error[] = []): readonly Error[] =>
    error instanceof Error && !errors.includes(error) ? listCauses(error.cause, [...errors, error]) : errors

const readStackFrames = ({ message, stack = '' }: Error) =>
    stack
        .replace(message, '')
        .split('\n')
        .filter((line) => STACK_FRAME_PATTERN.test(line))
        .join('\n')

const omitQueryValues = (error: Error) => ({
    name: error.name,
    ...('code' in error && { code: error.code }),
    ...('query' in error && { query: error.query }),
    stack: readStackFrames(error),
})

/**
 * Prepares an error for the server log. The message, the stack and the `params` of a failed database query hold the values that were being saved,
 * such as an email or a session token. When the error or one of its causes is such a failure, only the names, the codes, the query text and the stack positions stay.
 * @param error - the thrown value, returned as it is when no query failed
 */
export const toLoggableError = (error: unknown) => {
    const errors = listCauses(error)
    return errors.some((item) => 'params' in item) ? errors.map(omitQueryValues) : error
}

/**
 * Turns anything thrown while handling a request into an `ApiError`. Unknown errors are logged and lose their original text.
 * Call `unstable_rethrow` first, because `redirect` and `notFound` are thrown as errors too.
 * @param error - the thrown value
 */
export const toApiError = (error: unknown) => {
    if (isApiError(error)) return error
    if (error instanceof z.ZodError) return new ApiError('VALIDATION_ERROR', error.issues[0]?.message)

    console.error('[api] 예상하지 못한 오류', toLoggableError(error))
    return new ApiError('INTERNAL_ERROR')
}
