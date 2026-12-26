import { type NextRequest, NextResponse } from 'next/server'
import { hasSessionCookie, HUB_SESSION_COOKIE_NAME, type SessionCookieName } from '@shared/api/hub-cookie'
import { createLoginHref } from '@shared/lib/login-path'

export type SessionStepConfig = {
    /** The default is the session of the hub login. */
    sessionCookieName?: SessionCookieName
    protectedPatterns: readonly RegExp[]
    loginPath: string
    /** Leaves out the page to return to, for a site whose sign-in always ends on the home page. */
    isNextPathOmitted?: boolean
}

export const redirectToLogin = (
    request: NextRequest,
    { sessionCookieName = HUB_SESSION_COOKIE_NAME, protectedPatterns, loginPath, isNextPathOmitted = false }: SessionStepConfig,
    { pathname, localePrefix }: { pathname: string; localePrefix: string },
) => {
    if (!protectedPatterns.some((pattern) => pattern.test(pathname))) return null
    if (hasSessionCookie(request.headers.get('Cookie'), sessionCookieName)) return null

    const localizedLoginPath = `${localePrefix}${loginPath}`
    const loginHref = createLoginHref(`${localePrefix}${pathname}${request.nextUrl.search}`, { loginPath: localizedLoginPath })
    return NextResponse.redirect(new URL(isNextPathOmitted ? localizedLoginPath : loginHref, request.url))
}
