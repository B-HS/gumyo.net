import { getSessionCookie } from 'better-auth/cookies'
import { type NextRequest, NextResponse } from 'next/server'
import { createLoginHref } from '@shared/lib/login-path'

export type SessionStepConfig = { cookiePrefix?: string; protectedPatterns: readonly RegExp[]; loginPath: string }

export const redirectToLogin = (
    request: NextRequest,
    { cookiePrefix, protectedPatterns, loginPath }: SessionStepConfig,
    { pathname, localePrefix }: { pathname: string; localePrefix: string },
) => {
    if (!protectedPatterns.some((pattern) => pattern.test(pathname))) return null
    if (getSessionCookie(request, { cookiePrefix }) !== null) return null

    const loginHref = createLoginHref(`${localePrefix}${pathname}${request.nextUrl.search}`, { loginPath: `${localePrefix}${loginPath}` })
    return NextResponse.redirect(new URL(loginHref, request.url))
}
