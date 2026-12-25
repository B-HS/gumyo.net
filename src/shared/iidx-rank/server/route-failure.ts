import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { isApiError, toLoggableError } from '@shared/api/api-error'
import { errorResponse } from '@shared/server/route-handler'

type RouteFailure = { code: string; message: string; status: number }

/**
 * Logs why a route failed and returns the response of that route. An `ApiError` is not logged again, because the code that threw it already did.
 * @param error - the value caught by the route
 */
export const failWithLog = (error: unknown, { code, message, status }: RouteFailure) => {
    unstable_rethrow(error)
    if (!isApiError(error)) console.error(`[iidx-rank] ${code}`, toLoggableError(error))
    return errorResponse(code, message, status)
}
