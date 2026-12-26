import type { AuthFailure } from '@entities/auth/auth-error'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

const NOT_CONFIGURED_CODE = 'SERVICE_NOT_CONFIGURED'
const UNAVAILABLE_STATUSES: readonly number[] = [HTTP_STATUS.BAD_GATEWAY, HTTP_STATUS.SERVICE_UNAVAILABLE, HTTP_STATUS.GATEWAY_TIMEOUT]

/** Turns a failed auth request into the `RATE_LIMITED` or `SERVICE_UNAVAILABLE` error that every site words, or `null` when waiting does not help. */
export const toAuthRefusal = (failure: AuthFailure | null) => {
    if (failure?.kind !== 'response') return null

    const { code, status, details } = failure
    if (status === HTTP_STATUS.TOO_MANY_REQUESTS) return new ApiError('RATE_LIMITED', undefined, { status, details })
    if (code !== NOT_CONFIGURED_CODE && UNAVAILABLE_STATUSES.includes(status))
        return new ApiError('SERVICE_UNAVAILABLE', undefined, { status, details })
    return null
}
