import 'server-only'
import { getLocale } from 'next-intl/server'
import { headers } from 'next/headers'
import { getAuth } from '@entities/trip/auth/auth.server'
import { ApiError } from '@shared/api/api-error'
import { REQUEST_PATH_HEADER } from '@shared/constants/site'
import { redirect } from '@shared/i18n/navigation'
import { routing } from '@shared/i18n/routing'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { createLoginHref } from '@shared/lib/login-path'
import { createSessionReader } from '@shared/server/create-session-reader'
import { AUTH_COOKIE_PREFIX } from '@shared/trip/constants/auth'
import { HOME_PATH, LOGIN_PATH } from '@shared/trip/constants/route'

export const getServerSession = createSessionReader({ getAuth, cookiePrefix: AUTH_COOKIE_PREFIX })

export type TripSession = NonNullable<Awaited<ReturnType<typeof getServerSession>>>

const redirectToLogin = async () => {
    const nextPath = (await headers()).get(REQUEST_PATH_HEADER) ?? HOME_PATH
    const locale = await getLocale().catch(() => routing.defaultLocale)
    return redirect({ href: createLoginHref(nextPath, { loginPath: LOGIN_PATH }), locale })
}

/** Returns the signed-in user or redirects to the login page, which leads back to the page of the request. */
export const requireUser = async () => {
    const session = await getServerSession()
    return session === null ? redirectToLogin() : session.user
}

/** Returns the signed-in administrator. Throws `FORBIDDEN` for other users, so a page that should look missing checks the role itself and calls `notFound()`. */
export const requireAdmin = async () => {
    const user = await requireUser()
    if (!isAdminRole(user.role)) throw new ApiError('FORBIDDEN')
    return user
}
