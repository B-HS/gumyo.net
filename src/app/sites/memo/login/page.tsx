import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { APP_PATH, LOGIN_PATH, LOGIN_PROVIDERS } from '@shared/memo/constants/site'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { MemoLogin } from '@widgets/memo/login/memo-login.client'
import { PublicFrame } from '@widgets/memo/public-frame/public-frame.client'

type LoginPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const NEXT_PATH_OPTIONS = { fallback: APP_PATH, loginPaths: [LOGIN_PATH] }

export const generateMetadata = async () => ({ title: MEMO_CATALOGS[await getMemoLocale()].memo.loginTitle })

const LoginPage: FC<LoginPageProps> = async ({ searchParams }) => {
    const [query, session, locale] = await Promise.all([searchParams, getHubSession(), getMemoLocale()])

    return (
        <PublicFrame>
            <MemoLogin
                user={session ? { name: session.user.name } : null}
                nextPath={resolveNextPath(query[NEXT_PATH_PARAM], NEXT_PATH_OPTIONS)}
                errorMessage={getSignInReasonMessage(query.error, locale)}
                failedProvider={LOGIN_PROVIDERS.find((provider) => provider === query[LOGIN_PROVIDER_PARAM])}
            />
        </PublicFrame>
    )
}

export default LoginPage
