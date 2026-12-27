import 'server-only'
import { getLocale } from 'next-intl/server'
import { headers } from 'next/headers'
import { createHubSessionReader } from '@entities/auth/session.server'
import { tripSessionSchema } from '@entities/trip/auth/session.schema'
import { HUB_SESSION_COOKIE_NAME } from '@shared/api/hub-cookie'
import { REQUEST_PATH_HEADER } from '@shared/constants/site'
import { redirect } from '@shared/i18n/navigation'
import { routing } from '@shared/i18n/routing'
import { createLoginHref, NEXT_PATH_PARAM } from '@shared/lib/login-path'
import { createSearch } from '@shared/lib/search-params'
import { HOME_PATH, LOGIN_PATH, WELCOME_PATH } from '@shared/trip/constants/route'

/** Reads who is signed in to the hub, as this site sees them. It throws when the hub does not answer, and somebody whom the site banned counts as signed out. */
export const { readSession: getServerSession } = createHubSessionReader({
    path: '/api/trip/auth/get-session',
    sessionCookieName: HUB_SESSION_COOKIE_NAME,
    schema: tripSessionSchema,
})

const BANNED_ERROR_CODE = 'BANNED_USER'

const redirectBefore = async (createHref: (nextPath: string) => string) => {
    const nextPath = (await headers()).get(REQUEST_PATH_HEADER) ?? HOME_PATH
    const locale = await getLocale().catch(() => routing.defaultLocale)
    return redirect({ href: createHref(nextPath), locale })
}

/** Leads to the login page, which leads back to the page of the request. */
export const redirectToLogin = () => redirectBefore((nextPath) => createLoginHref(nextPath, { loginPath: LOGIN_PATH }))

/** Leads to the login page, which tells why it did not work. For somebody who is signed in to the hub but whom this site banned. */
export const redirectBannedToLogin = () =>
    redirectBefore((nextPath) => `${LOGIN_PATH}${createSearch({ [NEXT_PATH_PARAM]: nextPath, error: BANNED_ERROR_CODE })}`)

/** Leads somebody without a profile or a current consent to the page that asks for them, which leads back to the page of the request. */
export const redirectToWelcome = () => redirectBefore((nextPath) => createLoginHref(nextPath, { loginPath: WELCOME_PATH }))

/** Returns the signed-in user. Visitors go to the login page, and whoever still has to agree to the documents to the welcome page. Both lead back to the page of the request. */
export const requireUser = async () => {
    const session = await getServerSession()
    if (session === null) return redirectToLogin()
    return session.user.hasProfile && session.user.hasAgreed ? session.user : redirectToWelcome()
}
