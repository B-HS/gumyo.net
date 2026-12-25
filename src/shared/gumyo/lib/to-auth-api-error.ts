import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

type AuthClientError = { status: number; code?: string; message?: string }

const CODE_BY_STATUS = new Map<number, string>([
    [HTTP_STATUS.UNAUTHORIZED, 'UNAUTHORIZED'],
    [HTTP_STATUS.FORBIDDEN, 'FORBIDDEN'],
    [HTTP_STATUS.NOT_FOUND, 'NOT_FOUND'],
    [HTTP_STATUS.TOO_MANY_REQUESTS, 'RATE_LIMITED'],
])

/** Turns the `error` that `authClient.$fetch` resolves with into an `ApiError`. An answer without a code gets the common one for its status. */
export const toAuthApiError = ({ status, code, message }: AuthClientError) =>
    new ApiError(code ?? CODE_BY_STATUS.get(status) ?? 'INTERNAL_ERROR', message, { status })
