import { z } from 'zod'
import { type AuthFailure, getAuthErrorKey, getSocialAuthErrorKey } from '@entities/auth/auth-error'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

export type SignInFailure = AuthFailure & { retryAfter?: unknown }

const SECONDS_PER_MINUTE = 60
const TOO_MANY_ATTEMPTS_CODE = 'TOO_MANY_ATTEMPTS'
const BANNED_USER_CODE = 'BANNED_USER'

const KEY = {
    BANNED_USER: 'auth.errors.BANNED_USER',
    COOKIES_BLOCKED: 'auth.errors.COOKIES_BLOCKED',
    TOO_MANY_ATTEMPTS: 'auth.errors.TOO_MANY_ATTEMPTS',
} as const

const KEY_BY_RETURN_CODE = new Map(
    Object.entries({
        BANNED_USER: KEY.BANNED_USER,
        cookies_blocked: KEY.COOKIES_BLOCKED,
        too_many_requests: 'auth.errors.RATE_LIMITED',
        internal_error: 'auth.errors.SERVICE_UNAVAILABLE',
    } as const),
)

const retryAfterSchema = z.number().positive()

/** Turns an error of `clientFetch` into a failure that `getSignInFailureMessage` words. */
export const toSignInFailure = (error: unknown): SignInFailure => {
    if (!isApiError(error)) return { kind: 'response', status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
    if (error.code === 'NETWORK') return { kind: 'network' }

    return { kind: 'response', code: error.code, status: error.status, retryAfter: error.details?.retryAfter }
}

/**
 * Picks the message for a request that signs somebody in or proves who they are. Pass both values to the translator.
 * Too many wrong passwords for one account are told apart from too many requests, because only then does the hub say how long to wait.
 */
export const getSignInFailureMessage = (failure: SignInFailure) => {
    if (failure.kind === 'response' && failure.code === BANNED_USER_CODE) return { key: KEY.BANNED_USER }

    const retryAfter = retryAfterSchema.safeParse(failure.retryAfter)
    if (failure.kind === 'response' && failure.code === TOO_MANY_ATTEMPTS_CODE && retryAfter.success)
        return { key: KEY.TOO_MANY_ATTEMPTS, values: { minutes: Math.ceil(retryAfter.data / SECONDS_PER_MINUTE) } }

    return { key: getAuthErrorKey(failure) }
}

/** Picks the message key for the reason that the hub adds to the address when somebody comes back without being signed in. */
export const getReturnErrorKey = (code: string) => KEY_BY_RETURN_CODE.get(code) ?? getSocialAuthErrorKey(code)
