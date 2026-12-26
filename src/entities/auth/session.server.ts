import 'server-only'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { cache } from 'react'
import type { z } from 'zod'
import { sessionSchema } from '@entities/auth/session.schema'
import { toApiError } from '@shared/api/api-error'
import { hasSessionCookie, HUB_SESSION_COOKIE_NAME, type SessionCookieName } from '@shared/api/hub-cookie'
import { requestAsViewer } from '@shared/api/hub-server-fetch'
import { parseApiResponse } from '@shared/api/parse-api-response'

type HubSessionReaderOptions<Schema extends z.ZodType> = { path: string; sessionCookieName: SessionCookieName; schema: Schema }

const SESSION_TIMEOUT_MS = 5000

/**
 * Creates the two functions that read a session kept by the hub, each once per render. Call it at the top of a module, because the results are remembered per function.
 * `readSession` resolves to `null` when nobody is signed in and throws an `ApiError` when the session could not be read, or not in time.
 * `getSession` reads the same session, but a failed request is logged and counts as signed out.
 * The hub is told not to extend the session, because a cookie renewed here would not reach the browser.
 */
export const createHubSessionReader = <Schema extends z.ZodType>({ path, sessionCookieName, schema }: HubSessionReaderOptions<Schema>) => {
    const readSession = cache(async () => {
        if (!hasSessionCookie((await headers()).get('Cookie'), sessionCookieName)) return null

        const response = await requestAsViewer(path, {
            sessionCookieName,
            query: { disableRefresh: true },
            signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
        })
        return parseApiResponse(response, schema)
    })

    const getSession = cache(async () => {
        try {
            return await readSession()
        } catch (error) {
            unstable_rethrow(error)
            const { code, status } = toApiError(error)
            console.error(`[auth] 세션을 읽지 못해 비로그인으로 다룬다: ${code} (${status})`)
            return null
        }
    })

    return { readSession, getSession }
}

/** The session of the hub login, which most sites share. */
export const { readSession: readHubSession, getSession: getHubSession } = createHubSessionReader({
    path: '/api/auth/get-session',
    sessionCookieName: HUB_SESSION_COOKIE_NAME,
    schema: sessionSchema,
})
