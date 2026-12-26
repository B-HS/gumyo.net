import { isApiError } from '@shared/api/api-error'
import { getRetryMessage } from '@shared/rirekisyo/lib/get-retry-message'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { requestFailed, offline, signedOut, missing, changedElsewhere, invalid, tooLarge } = RIREKISYO_MESSAGES.document

const MESSAGE_BY_CODE = new Map<string, string>([
    ['NETWORK', offline],
    ['UNAUTHORIZED', signedOut],
    ['RESUME_NOT_FOUND', missing],
    ['RESUME_CONFLICT', changedElsewhere],
    ['VALIDATION_ERROR', invalid],
    ['PAYLOAD_TOO_LARGE', tooLarge],
])

/** Turns a failed request for a document into a Japanese sentence. The text of the hub is not shown, because it is written for developers. */
export const getDocumentErrorMessage = (error: unknown) =>
    (isApiError(error) ? (MESSAGE_BY_CODE.get(error.code) ?? getRetryMessage(error)) : undefined) ?? requestFailed
