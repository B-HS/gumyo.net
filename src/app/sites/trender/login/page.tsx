import type { Metadata } from 'next'
import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { LoginPage } from '@widgets/trender/login-page/login-page'

const HOME_PATH = '/'

export const metadata: Metadata = { title: '로그인' }

const LoginRoute: FC<PageProps<'/sites/trender/login'>> = async ({ searchParams }) => {
    const [query, session] = await Promise.all([searchParams, getHubSession()])

    return (
        <LoginPage
            user={session ? { name: session.user.name } : null}
            nextPath={resolveNextPath(query[NEXT_PATH_PARAM], { fallback: HOME_PATH })}
            errorMessage={getSignInReasonMessage(query.error, 'ko')}
        />
    )
}

export default LoginRoute
