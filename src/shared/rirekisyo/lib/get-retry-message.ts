import { type ApiError, type ErrorMessageByCode, findErrorMessage } from '@shared/api/api-error'
import { getRetryWait } from '@shared/api/retry-wait'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type Details = ApiError['details']

const { rateLimited, unavailable, retry, retryLater } = RIREKISYO_MESSAGES.refusal

const createRetrySentence = (details: Details) => {
    const { unit, count } = getRetryWait(details)
    return unit === 'unknown' ? retryLater : retry[unit](count)
}

const MESSAGE_BY_CODE: ErrorMessageByCode = {
    RATE_LIMITED: (details) => `${rateLimited}${createRetrySentence(details)}`,
    SERVICE_UNAVAILABLE: (details) => `${unavailable}${createRetrySentence(details)}`,
}

/** Returns the Japanese sentence for a refusal that ends by itself, with the wait when the hub sent one, or `undefined` for another failure. */
export const getRetryMessage = (error: ApiError) => findErrorMessage(error, MESSAGE_BY_CODE)
