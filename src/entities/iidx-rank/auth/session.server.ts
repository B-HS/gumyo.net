import 'server-only'
import { createHubSessionReader } from '@entities/auth/session.server'
import { sessionSchema } from '@entities/iidx-rank/auth/session.schema'
import { IIDX_SESSION_COOKIE_NAME } from '@shared/iidx-rank/constants/site'

/**
 * Reads the session of the site once per render. It is `null` when nobody is signed in, and also for a user of the hub who has no account here yet.
 * It throws when the session cannot be read, so a screen never shows a signed-in visitor as signed out.
 */
export const { readSession } = createHubSessionReader({
    path: '/api/iidx/auth/get-session',
    sessionCookieName: IIDX_SESSION_COOKIE_NAME,
    schema: sessionSchema,
})
