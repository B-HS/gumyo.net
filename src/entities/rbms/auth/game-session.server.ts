import 'server-only'
import { getLocale } from 'next-intl/server'
import { requireUser } from '@entities/rbms/auth/session.server'
import { getPathname, redirect } from '@shared/i18n/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import { CONNECT_PATH } from '@shared/rbms/constants/route'

/**
 * Returns the signed-in user who has a game account. The hub refuses the data of a player without one, so such a user links or makes one first.
 * @param nextPath - the path to return to, without the locale
 */
export const requireGameUser = async (nextPath: string) => {
    const [user, locale] = await Promise.all([requireUser(nextPath), getLocale()])
    if (user.loginId !== null) return { ...user, loginId: user.loginId }

    return redirect({ href: createLoginHref(getPathname({ href: nextPath, locale }), { loginPath: CONNECT_PATH }), locale })
}
