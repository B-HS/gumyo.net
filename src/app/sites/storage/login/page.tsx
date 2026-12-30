import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { getStorageLocale } from '@shared/storage/i18n/get-storage-locale'
import { LOGIN_PATH, LOGIN_PROVIDERS, WORKSPACE_PATH } from '@shared/storage/constants/site'
import { SiteMain } from '@shared/ui/site-main'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { StorageLogin } from '@widgets/storage/login/storage-login.client'

type LoginPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const HOME_PATH = '/'
const NEXT_PATH_OPTIONS = { fallback: WORKSPACE_PATH, loginPaths: [LOGIN_PATH, '/register'] }

const LoginPage: FC<LoginPageProps> = async ({ searchParams }) => {
    const [query, session, locale] = await Promise.all([searchParams, getHubSession(), getStorageLocale()])
    const nextPath = resolveNextPath(query[NEXT_PATH_PARAM], NEXT_PATH_OPTIONS)

    return (
        <SiteMain>
            <StorageLogin
                user={session ? { name: session.user.name } : null}
                nextPath={nextPath}
                backPath={session ? nextPath : HOME_PATH}
                errorMessage={getSignInReasonMessage(query.error, locale)}
                failedProvider={LOGIN_PROVIDERS.find((provider) => provider === query[LOGIN_PROVIDER_PARAM])}
            />
        </SiteMain>
    )
}

export default LoginPage
