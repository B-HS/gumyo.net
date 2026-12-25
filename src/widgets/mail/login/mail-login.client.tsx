'use client'

import { useTranslations } from 'next-intl'
import { useEffect, type FC } from 'react'
import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { LoginCard } from '@features/mail/login-card/login-card'

export type MailLoginProps = { hasReturnError: boolean }

const MAIL_PATH = '/mail'

export const MailLogin: FC<MailLoginProps> = ({ hasReturnError }) => {
    const t = useTranslations()
    const { pendingProvider, failure, signIn } = useSocialSignIn({
        client: authClient,
        getCallbackPath: () => MAIL_PATH,
        getErrorPath: () => window.location.pathname,
    })
    const failureMessage = t('auth.loginFailed')

    useEffect(() => {
        if (failure) toast.error(failureMessage)
    }, [failure, failureMessage])

    useEffect(() => {
        if (!hasReturnError) return
        const timer = window.setTimeout(() => toast.error(failureMessage))
        return () => window.clearTimeout(timer)
    }, [hasReturnError, failureMessage])

    return (
        <main className='grid min-h-dvh place-items-center bg-background p-4 text-foreground'>
            <LoginCard
                title={t('auth.signIn')}
                description={t('auth.loginDescription')}
                buttonLabel={t('auth.loginWithGithub')}
                pendingLabel={t('common.loading')}
                isPending={pendingProvider !== null}
                onLogin={() => signIn('github')}
            />
        </main>
    )
}
