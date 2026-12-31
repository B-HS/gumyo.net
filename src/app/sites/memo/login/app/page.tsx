import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { NEXT_PATH_PARAM } from '@shared/lib/login-path'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { APP_LOGIN_PATH, LOGIN_PROVIDERS } from '@shared/memo/constants/site'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { AppLogin } from '@widgets/memo/login/app-login.client'
import { AppLoginBroken } from '@widgets/memo/login/app-login-broken.client'
import { PublicFrame } from '@widgets/memo/public-frame/public-frame.client'

type AppLoginPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const CHALLENGE_PARAM = 'challenge'
/** SHA-256 in base64url. */
const CHALLENGE = /^[\w-]{43}$/

/** A sign-in that has failed comes back with the page to go on to, which is this one. */
const readChallenge = (query: Awaited<AppLoginPageProps['searchParams']>) => {
    const nextPath = readFirstParam(query[NEXT_PATH_PARAM])
    const value = readFirstParam(query[CHALLENGE_PARAM]) ?? new URLSearchParams(nextPath?.split('?')[1]).get(CHALLENGE_PARAM)
    return value && CHALLENGE.test(value) ? value : null
}

export const generateMetadata = async () => ({ title: MEMO_CATALOGS[await getMemoLocale()].memo.appLogin.title, robots: NO_INDEX_ROBOTS })

const AppLoginPage: FC<AppLoginPageProps> = async ({ searchParams }) => {
    const [query, session, locale] = await Promise.all([searchParams, getHubSession(), getMemoLocale()])
    const challenge = readChallenge(query)
    const provider = LOGIN_PROVIDERS.find((known) => known === query[LOGIN_PROVIDER_PARAM])
    const errorMessage = getSignInReasonMessage(query.error, locale)

    if (challenge === null) {
        return (
            <PublicFrame>
                <AppLoginBroken />
            </PublicFrame>
        )
    }

    return (
        <PublicFrame>
            <AppLogin
                challenge={challenge}
                user={session ? { name: session.user.name } : null}
                nextPath={`${APP_LOGIN_PATH}${createSearch({ [CHALLENGE_PARAM]: challenge })}`}
                errorMessage={errorMessage}
                failedProvider={errorMessage === null ? null : provider}
                initialProvider={errorMessage === null ? provider : null}
            />
        </PublicFrame>
    )
}

export default AppLoginPage
