import 'server-only'
import { getLocale } from 'next-intl/server'
import { createHubSessionReader } from '@entities/auth/session.server'
import { sessionSchema } from '@entities/rbms/auth/auth.schema'
import { getPathname, redirect } from '@shared/i18n/navigation'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { createLoginHref } from '@shared/lib/login-path'
import { RBMS_SESSION_COOKIE_NAME } from '@shared/rbms/constants/site'

/** Reads the session of the site, which holds both ways to sign in. `readSession` throws when it cannot be read, and `getSession` counts that as signed out. */
export const { readSession, getSession } = createHubSessionReader({
    path: '/api/rbms/auth/get-session',
    sessionCookieName: RBMS_SESSION_COOKIE_NAME,
    schema: sessionSchema,
})

/**
 * Returns the signed-in user, or opens the sign-in page. Every page that reads private data calls this itself, because its layout is drawn at the same time.
 * @param nextPath - the path to return to, without the locale
 */
export const requireUser = async (nextPath: string) => {
    const [session, locale] = await Promise.all([readSession(), getLocale()])
    if (session !== null) return session.user

    return redirect({ href: createLoginHref(getPathname({ href: nextPath, locale })), locale })
}

/** Returns the signed-in administrator. Others go to the home page. The password of the game makes nobody an administrator. */
export const requireAdmin = async (nextPath: string) => {
    const user = await requireUser(nextPath)
    if (isAdminRole(user.role)) return user

    return redirect({ href: '/', locale: await getLocale() })
}
