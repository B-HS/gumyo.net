import type { ApiErrorDetails } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

export type AuthFailure = { kind: 'network' } | { kind: 'response'; code?: string; status: number; details?: ApiErrorDetails }

const FAILURE_KEY = {
    NETWORK: 'auth.errors.NETWORK_ERROR',
    RATE_LIMITED: 'auth.errors.RATE_LIMITED',
    SERVER: 'auth.errors.SERVICE_UNAVAILABLE',
    UNKNOWN: 'auth.errors.fallback',
    UNKNOWN_SOCIAL: 'auth.errors.SOCIAL_ERROR',
} as const

const KEY_BY_CODE = new Map(
    Object.entries({
        INVALID_ORIGIN: 'auth.errors.INVALID_ORIGIN',
        MISSING_OR_NULL_ORIGIN: 'auth.errors.INVALID_ORIGIN',
        INVALID_CALLBACK_URL: 'auth.errors.INVALID_ORIGIN',
        INVALID_ERROR_CALLBACK_URL: 'auth.errors.INVALID_ORIGIN',
        USER_ALREADY_EXISTS: 'auth.errors.USER_ALREADY_EXISTS',
        USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'auth.errors.USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
        USER_NOT_FOUND: 'auth.errors.USER_NOT_FOUND',
        INVALID_EMAIL: 'auth.errors.INVALID_EMAIL',
        INVALID_EMAIL_OR_PASSWORD: 'auth.errors.INVALID_EMAIL_OR_PASSWORD',
        INVALID_USERNAME_OR_PASSWORD: 'auth.errors.INVALID_USERNAME_OR_PASSWORD',
        INVALID_PASSWORD: 'auth.errors.INVALID_PASSWORD',
        INVALID_USER: 'auth.errors.INVALID_USER',
        PASSWORD_TOO_SHORT: 'auth.errors.PASSWORD_TOO_SHORT',
        PASSWORD_TOO_LONG: 'auth.errors.PASSWORD_TOO_LONG',
        USERNAME_IS_ALREADY_TAKEN: 'auth.errors.USERNAME_IS_ALREADY_TAKEN',
        USERNAME_TOO_SHORT: 'auth.errors.USERNAME_TOO_SHORT',
        USERNAME_TOO_LONG: 'auth.errors.USERNAME_TOO_LONG',
        INVALID_USERNAME: 'auth.errors.INVALID_USERNAME',
        INVALID_DISPLAY_USERNAME: 'auth.errors.INVALID_DISPLAY_USERNAME',
        USERNAME_IS_IMMUTABLE: 'auth.errors.USERNAME_IS_IMMUTABLE',
        CREDENTIAL_ACCOUNT_NOT_FOUND: 'auth.errors.CREDENTIAL_ACCOUNT_NOT_FOUND',
        EMAIL_NOT_VERIFIED: 'auth.errors.EMAIL_NOT_VERIFIED',
        VERIFICATION_EMAIL_NOT_ENABLED: 'auth.errors.VERIFICATION_EMAIL_NOT_ENABLED',
        CONSENT_VERSION_MISMATCH: 'auth.errors.CONSENT_VERSION_MISMATCH',
        CONSENT_SAVE_FAILED: 'auth.errors.CONSENT_SAVE_FAILED',
        SESSION_EXPIRED: 'auth.errors.SESSION_EXPIRED',
        FAILED_TO_CREATE_USER: 'auth.errors.FAILED_TO_CREATE_USER',
        FAILED_TO_CREATE_SESSION: 'auth.errors.FAILED_TO_CREATE_SESSION',
        VALIDATION_ERROR: 'auth.errors.VALIDATION_ERROR',
        MISSING_FIELD: 'auth.errors.MISSING_FIELD',
        UNEXPECTED_ERROR: FAILURE_KEY.UNKNOWN,
    } as const),
)

const KEY_BY_SOCIAL_CODE = new Map(
    Object.entries({
        account_not_linked: 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED',
        unable_to_link_account: 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED',
        account_already_linked_to_different_user: 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED',
        email_does_not_match: 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED',
        access_denied: 'auth.errors.SOCIAL_CANCELLED',
        email_not_found: 'auth.errors.SOCIAL_EMAIL_MISSING',
        email_not_verified: 'auth.errors.SOCIAL_EMAIL_MISSING',
    } as const),
)

/** Every message key that `getAuthErrorKey` and `getSocialAuthErrorKey` can return. A site that uses them needs all of these in its messages. */
export const AUTH_ERROR_KEYS = [...new Set([...Object.values(FAILURE_KEY), ...KEY_BY_CODE.values(), ...KEY_BY_SOCIAL_CODE.values()])]

/**
 * Picks the message key for a failed auth request. A known code wins over a 5xx status, because a failed consent save sends both.
 */
export const getAuthErrorKey = (failure: AuthFailure) => {
    if (failure.kind === 'network') return FAILURE_KEY.NETWORK

    const { code = '', status } = failure
    if (status === HTTP_STATUS.TOO_MANY_REQUESTS) return FAILURE_KEY.RATE_LIMITED

    return KEY_BY_CODE.get(code) ?? (status >= HTTP_STATUS.INTERNAL_SERVER_ERROR ? FAILURE_KEY.SERVER : FAILURE_KEY.UNKNOWN)
}

/**
 * Picks the message key for the `error` value that a social sign-in adds to the address when it returns.
 */
export const getSocialAuthErrorKey = (code: string) => KEY_BY_SOCIAL_CODE.get(code) ?? FAILURE_KEY.UNKNOWN_SOCIAL
