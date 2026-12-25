import { getSessionCookie } from 'better-auth/cookies'
import { type NextRequest, NextResponse } from 'next/server'

export type SessionStepConfig = { cookiePrefix?: string; protectedPatterns: readonly RegExp[]; loginPath: string }

const NEXT_PATH_PARAM = 'next'

export const redirectToLogin = (
    request: NextRequest,
    { cookiePrefix, protectedPatterns, loginPath }: SessionStepConfig,
    { pathname, localePrefix }: { pathname: string; localePrefix: string },
) => {
    if (!protectedPatterns.some((pattern) => pattern.test(pathname))) return null
    if (getSessionCookie(request, { cookiePrefix }) !== null) return null

    const loginUrl = new URL(`${localePrefix}${loginPath}`, request.url)
    loginUrl.searchParams.set(NEXT_PATH_PARAM, `${localePrefix}${pathname}${request.nextUrl.search}`)
    return NextResponse.redirect(loginUrl)
}
