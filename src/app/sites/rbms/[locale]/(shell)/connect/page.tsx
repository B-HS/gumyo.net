import { getLocale, getTranslations } from 'next-intl/server'
import { redirect as redirectToPath } from 'next/navigation'
import type { FC } from 'react'
import { readConnection } from '@entities/rbms/account/account.server'
import { LOCALES } from '@shared/i18n/locale'
import { getPathname, redirect } from '@shared/i18n/navigation'
import { createLoginHref, NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { CONNECT_PATH, HOME_PATH, LOGIN_PATH, SETTINGS_PATH, SIGNUP_PATH } from '@shared/rbms/constants/route'
import { Connect } from '@widgets/rbms/auth/connect'

const ENTRY_PATHS = LOCALES.flatMap((locale) => [CONNECT_PATH, LOGIN_PATH, SIGNUP_PATH].map((href) => getPathname({ href, locale })))

export const generateMetadata = async () => {
    const t = await getTranslations('pages.route.connect')

    return { title: t('title'), robots: NO_INDEX_ROBOTS }
}

const ConnectPage: FC<PageProps<'/sites/rbms/[locale]/connect'>> = async ({ searchParams }) => {
    const [connection, locale, query] = await Promise.all([readConnection(), getLocale(), searchParams])
    const homePath = getPathname({ href: HOME_PATH, locale })
    const next = query[NEXT_PATH_PARAM]
    const nextPath = next === undefined ? null : resolveNextPath(next, { fallback: homePath, loginPaths: ENTRY_PATHS })
    if (connection === null) return redirect({ href: createLoginHref(nextPath ?? homePath, { homePath }), locale })

    const { userId, hub, account } = connection
    if (hub === null) return redirect({ href: SETTINGS_PATH, locale })
    if (account !== null && nextPath !== null) redirectToPath(nextPath)

    return <Connect key={userId} userId={userId} hub={hub} account={account} nextPath={nextPath} />
}

export default ConnectPage
