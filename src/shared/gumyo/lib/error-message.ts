import { COMMON_ERROR_MESSAGE, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

const MISSING_MESSAGE = '이미 없는 항목입니다.'
const RATE_LIMIT_CODES = ['RATE_LIMITED', 'RATE_LIMIT_EXCEEDED']

const CONSOLE_ERROR_MESSAGE = {
    ...COMMON_ERROR_MESSAGE,
    FORBIDDEN: '권한이 없습니다.',
    CREDENTIAL_LIMIT_EXCEEDED: '더 발급할 수 없습니다. 쓰지 않는 것을 먼저 폐기하세요.',
    SERVICE_NOT_CONFIGURED: '아직 설정되지 않은 기능입니다.',
} as const

/** Whether the target of a request no longer exists, so the list has to be read again. */
export const isMissing = (error: unknown) => isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND

const createRateLimitMessage = (seconds: unknown) =>
    typeof seconds === 'number' ? `요청이 많습니다. ${seconds}초 뒤 다시 시도하세요.` : '요청이 많습니다. 잠시 뒤 다시 시도하세요.'

/**
 * Picks the Korean sentence for a failed request. The text of the hub is English and is never shown.
 * @param messageByCode - sentences of one screen, which win over the common ones
 */
export const getConsoleErrorMessage = (error: unknown, fallback: string, messageByCode: Readonly<Record<string, string>> = {}) => {
    if (!isApiError(error)) return fallback

    const { code, details } = error
    const message = new Map(Object.entries({ ...CONSOLE_ERROR_MESSAGE, ...messageByCode })).get(code)
    if (message !== undefined) return message
    if (RATE_LIMIT_CODES.includes(code)) return createRateLimitMessage(details?.retryAfterSeconds)

    return isMissing(error) ? MISSING_MESSAGE : fallback
}
