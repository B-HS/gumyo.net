import { LOCALES, type Locale } from '@shared/i18n/locale'
import { getPathname } from '@shared/i18n/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import { HOME_PATH, WELCOME_PATH } from '@shared/trip/constants/route'

export const WELCOME_PATHS = LOCALES.map((locale) => getPathname({ href: WELCOME_PATH, locale }))

const QUERY_START = '?'

/**
 * Where a sign-in ends. The welcome page asks newcomers for their consent and a username, and sends everybody else straight on to `nextPath`.
 * @param nextPath - public path with its locale prefix and query
 */
export const createWelcomePath = (nextPath: string, locale: Locale) => {
    const [pathname = ''] = nextPath.split(QUERY_START)
    if (WELCOME_PATHS.includes(pathname)) return nextPath

    return createLoginHref(nextPath, {
        loginPath: getPathname({ href: WELCOME_PATH, locale }),
        homePath: getPathname({ href: HOME_PATH, locale }),
    })
}
