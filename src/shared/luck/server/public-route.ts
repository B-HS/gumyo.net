import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { describeApiError, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getLuckEnv } from '@shared/luck/server/env'

const NO_CONTENT_STATUS = 204
const RETRY_AFTER_SECONDS = 60
const MAX_LOG_LENGTH = 200
const LINE_BREAKS = /[\r\n]+/g

const withCors = (response: Response) => {
    const publicResponse = new Response(response.body, response)
    publicResponse.headers.set('Access-Control-Allow-Origin', getLuckEnv().ALLOWED_ORIGIN)
    return publicResponse
}

const logFailure = (error: unknown) => {
    const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error
    const reason = isApiError(error) ? describeApiError(error) : String(cause)
    console.error('[luck]', reason.replace(LINE_BREAKS, ' ').slice(0, MAX_LOG_LENGTH))
}

export const createJsonError = (message: string, status: number) =>
    Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })

const respondToHubLimit = (error: unknown) => {
    if (!isApiError(error) || error.status !== HTTP_STATUS.TOO_MANY_REQUESTS) throw error

    const response = createJsonError('Too many requests', HTTP_STATUS.TOO_MANY_REQUESTS)
    response.headers.set('Retry-After', String(RETRY_AFTER_SECONDS))
    return response
}

const createServerError = () => {
    const response = createJsonError('서버 오류가 발생했습니다', HTTP_STATUS.INTERNAL_SERVER_ERROR)
    try {
        return withCors(response)
    } catch {
        return response
    }
}

export const createPublicRoute =
    <Context>(handler: (request: Request, context: Context) => Promise<Response>) =>
    async (request: Request, context: Context) => {
        try {
            return withCors(await handler(request, context).catch(respondToHubLimit))
        } catch (error) {
            unstable_rethrow(error)
            logFailure(error)
            return createServerError()
        }
    }

export const respondPreflight = createPublicRoute(
    async () => new Response(null, { status: NO_CONTENT_STATUS, headers: { 'Access-Control-Allow-Methods': 'GET' } }),
)

export const respondNotFound = createPublicRoute(async () => createJsonError('Not Found', HTTP_STATUS.NOT_FOUND))
