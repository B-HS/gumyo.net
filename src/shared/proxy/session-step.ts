import { getSessionCookie } from 'better-auth/cookies'
import { type NextRequest, NextResponse } from 'next/server'
import { createLoginHref } from '@shared/lib/login-path'

export type SessionStepConfig = {
    cookiePrefix?: string
    protectedPatterns: readonly RegExp[]
    loginPath: string
    /** Leaves out the page to return to, for a site whose sign-in always ends on the home page. */
    isNextPathOmitted?: boolean
}

export const redirectToLogin = (
    request: NextRequest,
    { cookiePrefix, protectedPatterns, loginPath, isNextPathOmitted = false }: SessionStepConfig,
    { pathname, localePrefix }: { pathname: string; localePrefix: string },
) => {
    if (!protectedPatterns.some((pattern) => pattern.test(pathname))) return null
    if (getSessionCookie(request, { cookiePrefix }) !== null) return null

    const localizedLoginPath = `${localePrefix}${loginPath}`
    const loginHref = createLoginHref(`${localePrefix}${pathname}${request.nextUrl.search}`, { loginPath: localizedLoginPath })
    return NextResponse.redirect(new URL(isNextPathOmitted ? localizedLoginPath : loginHref, request.url))
}
