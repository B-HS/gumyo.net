import { z } from 'zod'
import { getRetryWait } from '@shared/api/retry-wait'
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
const SYSTEM_CODE_PATTERN = /^\w{1,64}$/

type ErrorMessage = string | ((details: ApiErrorDetails | undefined) => string)

export type ErrorMessageByCode = Readonly<Record<string, ErrorMessage>>

const KOREAN_WAIT_UNIT = { second: '초', minute: '분', hour: '시간' } as const

/** Words the wait that the hub sent, such as `37초 뒤`, or `잠시 뒤` when it sent none. */
export const getKoreanRetryWait = (details: ApiErrorDetails | undefined) => {
    const { unit, count } = getRetryWait(details)
    return `${unit === 'unknown' ? '잠시' : `${count}${KOREAN_WAIT_UNIT[unit]}`} 뒤`
}

const createRetrySentence = (details: ApiErrorDetails | undefined) => `${getKoreanRetryWait(details)} 다시 시도하세요.`

/** Korean sentences for the refusals that end by themselves. They name the wait when the hub sent one. */
export const RETRY_LATER_ERROR_MESSAGE = {
    RATE_LIMITED: (details) => `요청이 많습니다. ${createRetrySentence(details)}`,
    SERVICE_UNAVAILABLE: (details) => `지금은 사용할 수 없습니다. ${createRetrySentence(details)}`,
} as const satisfies ErrorMessageByCode

/** Korean sentences for the failures that every screen words in the same way. Spread them into the `messageByCode` of `getErrorMessage`. */
export const COMMON_ERROR_MESSAGE = {
    ...RETRY_LATER_ERROR_MESSAGE,
    NETWORK: '서버에 연결하지 못했습니다. 네트워크를 확인하세요.',
    UNAUTHORIZED: '로그인이 끊겼습니다. 다시 로그인하세요.',
} as const satisfies ErrorMessageByCode

export class ApiError extends Error {
    readonly code: string
    readonly status: number
    readonly details?: ApiErrorDetails

    /**
     * Creates an error that carries an API failure code. The message defaults to the code, so callers can tell that no text was given.
     * @param code - failure code sent by the hub, by our own routes, or listed in `COMMON_ERROR_STATUS`
     * @param message - text sent by the server
     * @param options - `status` defaults to the entry in `COMMON_ERROR_STATUS`, or 500 for an unlisted code. `cause` is for the server log only
     */
    constructor(
        code: string,
        message: string = code,
        { status, details, cause }: { status?: number; details?: ApiErrorDetails; cause?: string } = {},
    ) {
        super(message, cause === undefined ? undefined : { cause })
        this.name = 'ApiError'
        this.code = code
        this.status = status ?? STATUS_BY_CODE.get(code) ?? HTTP_STATUS.INTERNAL_SERVER_ERROR
        this.details = details
    }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError

/** Whether the requested thing does not exist, or not any more. */
export const isNotFoundError = (error: unknown) => isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND

/** Whether the hub refused for a while, because of too many requests or a closed service. The error may carry the wait. */
export const isRetryLaterError = (error: unknown): error is ApiError => isApiError(error) && Object.hasOwn(RETRY_LATER_ERROR_MESSAGE, error.code)

/** Whether a request with this status may have been carried out although its answer says or shows that it failed. */
export const isUnconfirmedStatus = (status: number) => status === HTTP_STATUS.NETWORK_FAILURE || status >= HTTP_STATUS.INTERNAL_SERVER_ERROR

/**
 * Whether a request failed because the visitor is not signed in any more.
 * It looks at the code and not at the status alone, because refused credentials of an AI provider also answer with 401.
 */
export const isSessionEnded = (error: unknown) => isApiError(error) && error.code === 'UNAUTHORIZED'

/** Returns the text that came with the error, or `null` when it carries only a code, which must not be shown to a visitor. */
export const getServerMessage = ({ code, message }: ApiError) => (message === code ? null : message)

/** Returns the sentence for the code of a failure, or `undefined` when the table has none. */
export const findErrorMessage = ({ code, details }: ApiError, messageByCode: ErrorMessageByCode) => {
    const message = new Map(Object.entries(messageByCode)).get(code)
    return typeof message === 'function' ? message(details) : message
}

/**
 * Picks the sentence for a failed request: the one for its code, then the text sent by the server, then `fallback`. The code itself is never shown.
 * @param error - the value that the request rejected with
 * @param messageByCode - sentences of the caller, which can spread `COMMON_ERROR_MESSAGE`
 */
export const getErrorMessage = (error: unknown, messageByCode: ErrorMessageByCode, fallback: string) => {
    if (!isApiError(error)) return fallback
    return findErrorMessage(error, messageByCode) ?? getServerMessage(error) ?? fallback
}

const listCauses = (error: unknown, errors: readonly Error[] = []): readonly Error[] =>
    error instanceof Error && !errors.includes(error) ? listCauses(error.cause, [...errors, error]) : errors

const readSystemCode = (error: Error) =>
    'code' in error && typeof error.code === 'string' && SYSTEM_CODE_PATTERN.test(error.code) ? error.code : undefined

const nameNetworkFailure = (error: unknown) => {
    const errors = listCauses(error)
    return errors.map(readSystemCode).findLast((code) => code !== undefined) ?? errors.at(-1)?.name
}

/**
 * Turns a rejected `fetch` or body read into a `NETWORK` error. A cancelled request keeps its `AbortError`.
 * The `cause` is a code such as `ECONNREFUSED` or a name such as `TimeoutError`. The original text is left out, because it can hold an address.
 * @param error - the value that `fetch` or the body reader rejected with
 */
export const toNetworkError = (error: unknown) =>
    error instanceof Error && error.name === ABORT_ERROR_NAME ? error : new ApiError('NETWORK', undefined, { cause: nameNetworkFailure(error) })

/** Words a failure for the server log: its code, its status and the cause of a failed connection, without the text of the server. */
export const describeApiError = ({ code, status, cause }: ApiError) => `${code} (${status})${typeof cause === 'string' ? `: ${cause}` : ''}`

/**
 * Turns anything thrown while handling a request into an `ApiError`. Unknown errors are logged and lose their original text.
 * Call `unstable_rethrow` first, because `redirect` and `notFound` are thrown as errors too.
 * @param error - the thrown value
 */
export const toApiError = (error: unknown) => {
    if (isApiError(error)) return error
    if (error instanceof z.ZodError) return new ApiError('VALIDATION_ERROR', error.issues[0]?.message)

    console.error('[api] 예상하지 못한 오류', error)
    return new ApiError('INTERNAL_ERROR')
}
