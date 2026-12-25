import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { createErrorBody, createSuccessBody } from '@shared/api/api-envelope'
import { getServerMessage, toApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

type RouteErrorOptions = { messages: Readonly<Record<string, string>> }

const PRIVATE_NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' }

export const successResponse = <Data>(data: Data, status: number = HTTP_STATUS.OK, headers: HeadersInit = PRIVATE_NO_STORE_HEADERS) =>
    Response.json(createSuccessBody(data), { status, headers })

export const errorResponse = (
    code: string,
    message: string,
    status: number = HTTP_STATUS.BAD_REQUEST,
    headers: HeadersInit = PRIVATE_NO_STORE_HEADERS,
) => Response.json(createErrorBody(code, message), { status, headers })

const toErrorStatus = (status: number) => {
    if (status === HTTP_STATUS.NETWORK_FAILURE) return HTTP_STATUS.SERVICE_UNAVAILABLE
    return status < HTTP_STATUS.BAD_REQUEST ? HTTP_STATUS.INTERNAL_SERVER_ERROR : status
}

export const createRouteErrorHandler =
    ({ messages }: RouteErrorOptions) =>
    <Context>(handler: (request: Request, context: Context) => Promise<Response>) =>
    async (request: Request, context: Context) => {
        try {
            return await handler(request, context)
        } catch (error) {
            unstable_rethrow(error)
            const failure = toApiError(error)
            const { code, status, details } = failure
            const body = createErrorBody(code, getServerMessage(failure) ?? messages[code] ?? code, details)
            return Response.json(body, { status: toErrorStatus(status), headers: PRIVATE_NO_STORE_HEADERS })
        }
    }
