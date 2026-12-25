import 'server-only'
import { getSessionCookie } from 'better-auth/cookies'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { cache } from 'react'
import { toApiError } from '@shared/api/api-error'

type SessionReaderOptions<Session> = {
    getAuth: () => { api: { getSession: (input: { headers: Headers; query: { disableRefresh: true } }) => Promise<Session | null> } }
    cookiePrefix?: string
}

/**
 * Creates the function that reads the session while a page is rendered. One render reads it once.
 * It never extends the session, because a page cannot send the new cookie and the next `get-session` call of the browser would not send it either.
 * Every screen for signed-in visitors has to read the session in the browser too, or its cookie expires.
 * It returns `null` only for a visitor without a session. A failed read throws an `ApiError` without the original error, because Next logs what a page throws and
 * a failed database query holds the session token.
 */
export const createSessionReader = <Session>({ getAuth, cookiePrefix }: SessionReaderOptions<Session>) =>
    cache(async () => {
        const requestHeaders = await headers()
        if (getSessionCookie(requestHeaders, { cookiePrefix }) === null) return null

        try {
            return await getAuth().api.getSession({ headers: requestHeaders, query: { disableRefresh: true } })
        } catch (error) {
            unstable_rethrow(error)
            throw toApiError(error)
        }
    })
