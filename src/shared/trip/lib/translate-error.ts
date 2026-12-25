import { getServerMessage, isApiError } from '@shared/api/api-error'
import { ERROR_MESSAGE } from '@shared/trip/constants/error-message'
import { translateMessage } from '@shared/trip/lib/message-key'

const MESSAGE_BY_CODE = new Map<string, string>(Object.entries(ERROR_MESSAGE))

/** Turns a failed request into a translated sentence. An error without a text of its own gets the sentence for its code, so the code is never shown. */
export const translateError = (t: Parameters<typeof translateMessage>[0], error: unknown) => {
    const message = isApiError(error) ? (getServerMessage(error) ?? MESSAGE_BY_CODE.get(error.code)) : undefined
    return translateMessage(t, message ?? ERROR_MESSAGE.INTERNAL_ERROR)
}
