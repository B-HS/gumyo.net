import { getLocale } from 'next-intl/server'
import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { MailLogin } from '@widgets/mail/login/mail-login.client'

const LoginPage: FC<PageProps<'/sites/mail/[locale]/login'>> = async ({ searchParams }) => {
    const [query, session, locale] = await Promise.all([searchParams, getHubSession(), getLocale()])

    return (
        <main className='flex min-h-dvh flex-col'>
            <MailLogin user={session ? { name: session.user.name } : null} errorMessage={getSignInReasonMessage(query.error, locale)} />
        </main>
    )
}

export default LoginPage
