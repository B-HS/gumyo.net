'use client'

import { useTranslations } from 'next-intl'
import { useEffect, type FC } from 'react'
import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import { toAuthRefusal } from '@entities/auth/to-auth-refusal'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { LoginCard } from '@features/mail/login-card/login-card'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'

export type MailLoginProps = { hasReturnError: boolean }

const MAIL_PATH = '/mail'

export const MailLogin: FC<MailLoginProps> = ({ hasReturnError }) => {
    const t = useTranslations()
    const { pendingProvider, failure, signIn } = useSocialSignIn({
        client: authClient,
        getCallbackPath: () => MAIL_PATH,
        getErrorPath: () => window.location.pathname,
    })
    const getMailErrorMessage = useMailErrorMessage()
    const failureMessage = t('auth.loginFailed')
    const refusal = toAuthRefusal(failure)
    const requestMessage = (refusal && getMailErrorMessage(refusal)) ?? failureMessage

    useEffect(() => {
        if (failure) toast.error(requestMessage)
    }, [failure, requestMessage])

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
