import { AI_STREAM_INTERRUPTED_CODE } from '@entities/ai/ai.api'
import { isApiError } from '@shared/api/api-error'
import { getRetryMessage } from '@shared/rirekisyo/lib/get-retry-message'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { requestFailed, interrupted, reauthRequired, modelsFailed, noConnection, tooLong } = RIREKISYO_MESSAGES.ai
const { offline, signedOut } = RIREKISYO_MESSAGES.document

const MESSAGE_BY_CODE = new Map<string, string>([
    ['NETWORK', offline],
    ['UNAUTHORIZED', signedOut],
    ['VALIDATION_ERROR', tooLong],
    ['PAYLOAD_TOO_LARGE', tooLong],
    [AI_STREAM_INTERRUPTED_CODE, interrupted],
    ['AI_PROVIDER_NOT_FOUND', noConnection],
    ['AI_CREDENTIALS_INVALID', reauthRequired],
    ['AI_REAUTH_REQUIRED', reauthRequired],
    ['AI_TOKEN_REFRESH_FAILED', reauthRequired],
    ['AI_MODEL_FETCH_FAILED', modelsFailed],
])

/** Turns a failed AI request into a Japanese sentence. The text of the hub is not shown, because it is Korean. */
export const getAiFailureMessage = (error: unknown) =>
    (isApiError(error) ? (MESSAGE_BY_CODE.get(error.code) ?? getRetryMessage(error)) : undefined) ?? requestFailed
