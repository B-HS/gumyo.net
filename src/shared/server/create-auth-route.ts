import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { toLoggableError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

type AuthServer = { handler: (request: Request) => Promise<Response> }

const PRIVATE_AUTH_HEADERS = { 'Cache-Control': 'private, no-store', 'Pragma': 'no-cache' }

export const withPrivateAuthHeaders = (response: Response) => {
    const headers = new Headers(response.headers)
    headers.delete('set-cookie')
    response.headers.getSetCookie().forEach((cookie) => headers.append('set-cookie', cookie))
    Object.entries(PRIVATE_AUTH_HEADERS).forEach(([name, value]) => headers.set(name, value))

    return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

/**
 * Creates the route of a better-auth server. When the server throws, the answer is a 503 that holds only a code, and the log leaves out the values of a failed query.
 * The better-auth options need `onAPIError: { throw: true }`. Without it better-auth catches a failed query itself, answers an empty 500 and
 * writes the whole error to the console, past its own `logger`, with the email, the password hash or the session token of the query.
 * They also need a `logger` that passes its arguments through `toLoggableError`, because better-auth logs a failed session read itself and answers its own 500.
 * @param getAuth - called for each request, so a build does not need the settings of the site
 */
export const createAuthRoute = (getAuth: () => AuthServer) => {
    const handleAuthRequest = async (request: Request) => {
        try {
            return withPrivateAuthHeaders(await getAuth().handler(request))
        } catch (error) {
            unstable_rethrow(error)
            console.error(toLoggableError(error))
            return Response.json({ code: 'SERVICE_UNAVAILABLE' }, { status: HTTP_STATUS.SERVICE_UNAVAILABLE, headers: PRIVATE_AUTH_HEADERS })
        }
    }

    return { GET: handleAuthRequest, POST: handleAuthRequest }
}
