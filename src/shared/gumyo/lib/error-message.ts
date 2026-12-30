import { COMMON_ERROR_MESSAGE, type ErrorMessageByCode, findErrorMessage, isApiError, isNotFoundError } from '@shared/api/api-error'

const MISSING_MESSAGE = '이미 없는 항목입니다.'

const CONSOLE_ERROR_MESSAGE = {
    ...COMMON_ERROR_MESSAGE,
    FORBIDDEN: '권한이 없습니다.',
    CREDENTIAL_LIMIT_EXCEEDED: '더 발급할 수 없습니다. 쓰지 않는 것을 먼저 폐기하세요.',
    SERVICE_NOT_CONFIGURED: '아직 설정되지 않은 기능입니다.',
} as const

/** Waits for the request of a dialog. `true` closes the dialog: the request succeeded, or its target was gone already. */
export const isDoneOrMissing = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch (error) {
        return isNotFoundError(error)
    }
}

/**
 * Picks the Korean sentence for a failed request. The text of the hub is not shown, because it does not say which action failed.
 * @param messageByCode - sentences of one screen, which win over the common ones
 */
export const getConsoleErrorMessage = (error: unknown, fallback: string, messageByCode: ErrorMessageByCode = {}) => {
    if (!isApiError(error)) return fallback

    const message = findErrorMessage(error, { ...CONSOLE_ERROR_MESSAGE, ...messageByCode })
    return message ?? (isNotFoundError(error) ? MISSING_MESSAGE : fallback)
}
