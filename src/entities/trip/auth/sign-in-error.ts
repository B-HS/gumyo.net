import type { AuthFailure } from '@entities/auth/auth-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

/** Picks the message key for a sign-in that the hub could not begin. */
export const getStartErrorKey = (failure: AuthFailure) => {
    if (failure.kind === 'network') return 'auth.errors.NETWORK_ERROR'
    return failure.status === HTTP_STATUS.TOO_MANY_REQUESTS ? 'auth.errors.RATE_LIMITED' : 'auth.errors.SERVICE_UNAVAILABLE'
}
