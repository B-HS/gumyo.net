import type { CommonErrorCode } from '@shared/api/api-error'
import type { MessageKey } from '@shared/trip/lib/message-key'

export const ERROR_MESSAGE = {
    UNAUTHORIZED: 'error.unauthorized',
    FORBIDDEN: 'error.forbidden',
    NOT_FOUND: 'error.notFound',
    VALIDATION_ERROR: 'error.invalidInput',
    MALFORMED_JSON: 'error.invalidJson',
    CONFLICT: 'error.staleResource',
    PRECONDITION_FAILED: 'error.staleResource',
    PRECONDITION_REQUIRED: 'error.ifMatchRequired',
    PAYLOAD_TOO_LARGE: 'error.requestTooLarge',
    RATE_LIMITED: 'error.rateLimited',
    INTERNAL_ERROR: 'error.internal',
    INVALID_RESPONSE: 'error.internal',
    NETWORK: 'auth.errors.NETWORK_ERROR',
    UPLOAD_NOT_CONFIGURED: 'error.uploadNotConfigured',
    AI_NOT_CONFIGURED: 'error.aiNotConfigured',
} as const satisfies Record<CommonErrorCode | 'UPLOAD_NOT_CONFIGURED' | 'AI_NOT_CONFIGURED', MessageKey>
