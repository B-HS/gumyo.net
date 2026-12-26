import { type AuthFailure, getSocialAuthErrorKey } from '@entities/auth/auth-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

const KEY_BY_HUB_CODE = new Map(
    Object.entries({
        BANNED_USER: 'auth.errors.BANNED_USER',
        cookies_blocked: 'auth.errors.COOKIES_BLOCKED',
        state_mismatch: 'auth.errors.COOKIES_BLOCKED',
        too_many_requests: 'auth.errors.RATE_LIMITED',
        internal_error: 'auth.errors.SERVICE_UNAVAILABLE',
    } as const),
)

/** Picks the message key for the `error` value that the hub adds to the address of the login page. */
export const getReturnedErrorKey = (code: string) => KEY_BY_HUB_CODE.get(code) ?? getSocialAuthErrorKey(code)

/** Picks the message key for a sign-in that the hub could not begin. */
export const getStartErrorKey = (failure: AuthFailure) => {
    if (failure.kind === 'network') return 'auth.errors.NETWORK_ERROR'
    return failure.status === HTTP_STATUS.TOO_MANY_REQUESTS ? 'auth.errors.RATE_LIMITED' : 'auth.errors.SERVICE_UNAVAILABLE'
}
