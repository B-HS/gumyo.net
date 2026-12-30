import type { Metadata } from 'next'
import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { SOCIAL_PROVIDERS } from '@shared/constants/auth'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { Login } from '@widgets/rirekisyo/login/login'

export const metadata: Metadata = { title: 'ログイン' }

const LoginPage: FC<PageProps<'/sites/rirekisyo/login'>> = async ({ searchParams }) => {
    const [query, session] = await Promise.all([searchParams, getHubSession()])

    return (
        <main className='flex min-h-dvh flex-col'>
            <Login
                user={session ? { name: session.user.name } : null}
                errorMessage={getSignInReasonMessage(query.error, 'ja')}
                failedProvider={SOCIAL_PROVIDERS.find((provider) => provider === query[LOGIN_PROVIDER_PARAM])}
            />
        </main>
    )
}

export default LoginPage
