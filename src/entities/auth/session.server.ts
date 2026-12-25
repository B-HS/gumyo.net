import 'server-only'
import { cookies } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { cache } from 'react'
import { sessionSchema } from '@entities/auth/session.schema'
import { toApiError } from '@shared/api/api-error'
import { requestAsViewer } from '@shared/api/hub-server-fetch'
import { parseApiResponse } from '@shared/api/parse-api-response'

const SESSION_PATH = '/api/auth/get-session'
const SESSION_COOKIE_NAME = 'better-auth.session_token'
const SESSION_TIMEOUT_MS = 5000

/**
 * Reads the hub session of the current visitor, once per render. Resolves to `null` when nobody is signed in and throws an `ApiError` when the session could not be read, or not in time.
 * The hub is told not to extend the session, because a cookie renewed here would not reach the browser.
 */
export const readHubSession = cache(async () => {
    const cookieStore = await cookies()
    if (!cookieStore.getAll().some(({ name }) => name.endsWith(SESSION_COOKIE_NAME))) return null

    const response = await requestAsViewer(SESSION_PATH, { query: { disableRefresh: true }, signal: AbortSignal.timeout(SESSION_TIMEOUT_MS) })
    return parseApiResponse(response, sessionSchema)
})

/** Reads the same session as `readHubSession`, but a failed request is logged and counts as signed out. */
export const getHubSession = cache(async () => {
    try {
        return await readHubSession()
    } catch (error) {
        unstable_rethrow(error)
        const { code, status } = toApiError(error)
        console.error(`[auth] 세션을 읽지 못해 비로그인으로 다룬다: ${code} (${status})`)
        return null
    }
})
