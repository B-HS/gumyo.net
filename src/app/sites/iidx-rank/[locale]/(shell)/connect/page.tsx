import { getLocale, getTranslations } from 'next-intl/server'
import { redirect as redirectToPath } from 'next/navigation'
import type { FC } from 'react'
import { readConnection } from '@entities/iidx-rank/account/account.server'
import { LOCALES } from '@shared/i18n/locale'
import { getPathname, redirect } from '@shared/i18n/navigation'
import { CONNECT_PATHNAME, SIGN_IN_ERROR_PARAM } from '@shared/iidx-rank/constants/auth'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { createSearch, mergeSearch, readFirstParam } from '@shared/lib/search-params'
import { NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { Connect } from '@widgets/iidx-rank/connect/connect'

type ConnectPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const HOME_PATHNAME = '/'
const SETTINGS_PATHNAME = '/settings'
const PLACEHOLDER_ORIGIN = 'http://next-path.invalid'
const CONNECT_PATHS = LOCALES.map((locale) => getPathname({ href: CONNECT_PATHNAME, locale }))

/** Leads somebody who is not signed in to where they were going. The screen there offers to sign in and names the reason. */
const createSignedOutPath = (path: string, error: string | undefined) => {
    const { pathname, search, hash } = new URL(path, PLACEHOLDER_ORIGIN)
    return `${pathname}${mergeSearch(search, { [SIGN_IN_ERROR_PARAM]: error })}${hash}`
}

const ConnectPage: FC<ConnectPageProps> = async ({ searchParams }) => {
    const [connection, query, locale] = await Promise.all([readConnection(), searchParams, getLocale()])
    const next = query[NEXT_PATH_PARAM]
    const error = readFirstParam(query[SIGN_IN_ERROR_PARAM])
    const homePath = getPathname({ href: HOME_PATHNAME, locale })
    const nextPath = next === undefined ? null : resolveNextPath(next, { fallback: homePath, loginPaths: CONNECT_PATHS })
    if (connection === null) return redirectToPath(createSignedOutPath(nextPath ?? homePath, error))

    const { hub, account } = connection
    if (hub === null) return redirect({ href: `${SETTINGS_PATHNAME}${createSearch({ [SIGN_IN_ERROR_PARAM]: error })}`, locale })
    if (account !== null && nextPath !== null) redirectToPath(nextPath)

    return <Connect hub={hub} account={account} nextPath={nextPath} />
}

export const generateMetadata = async () => {
    const t = await getTranslations('account')

    return { title: t('title'), robots: NO_INDEX_FOLLOW_ROBOTS }
}

export default ConnectPage
