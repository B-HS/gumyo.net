'use client'

import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Separator } from '@sharpening/core/components/separator'
import { Typography } from '@sharpening/core/components/typography'
import { useHubSignIn } from '@entities/auth/use-hub-sign-in'
import { useSignIn } from '@entities/rbms/auth/auth.query'
import type { SignInInput } from '@entities/rbms/auth/auth.schema'
import { useSignInErrorMessage } from '@entities/rbms/auth/use-sign-in-error-message'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import { AccountLoginForm } from '@features/rbms/auth/account-login-form'
import type { SocialProvider } from '@shared/constants/auth'
import { Link } from '@shared/i18n/navigation'
import { GUIDE_PATH, SIGNUP_PATH } from '@shared/rbms/constants/route'
import { ActionAlert } from '@shared/ui/action-alert'

type LoginProps = {
    /** Public path with its locale prefix that the sign-in ends on. */
    nextPath: string
    /** `error` value of the address, which a failed sign-in with GitHub or Google adds. */
    returnedErrorCode: string | null
}

const PROVIDERS = ['github', 'google'] as const satisfies readonly SocialProvider[]

/** The id and the password of the game come first, because many players have neither GitHub nor Google. */
export const Login: FC<LoginProps> = ({ nextPath, returnedErrorCode }) => {
    const t = useTranslations('browse.auth')
    const signIn = useSignIn()
    const social = useHubSignIn()
    const { getSignInMessage, getStartMessage, getReturnedMessage } = useSignInErrorMessage()

    const { reset: resetSignIn } = signIn
    const isSigningIn = signIn.isPending || signIn.isSuccess
    const returnedMessage = returnedErrorCode === null ? null : getReturnedMessage(returnedErrorCode)
    const socialMessage = social.failure === null ? returnedMessage : getStartMessage(social.failure)
    const isSocialMessageShown = signIn.isIdle && social.pendingProvider === null

    const handleSignIn = (input: SignInInput) =>
        signIn.mutate(input, {
            onSuccess: ({ user }) => {
                toast.success(t('loggedIn', { name: user.name }))
                window.location.assign(nextPath)
            },
        })

    useEffect(() => {
        const handlePageShow = ({ persisted }: PageTransitionEvent) => {
            if (persisted) resetSignIn()
        }

        window.addEventListener('pageshow', handlePageShow)
        return () => window.removeEventListener('pageshow', handlePageShow)
    }, [resetSignIn])

    return (
        <div className='flex flex-col gap-4'>
            <AccountLoginForm
                submitLabel={t('login')}
                pendingLabel={t('loggingIn')}
                failureTitle={t('loginFailed')}
                errorMessage={signIn.error && getSignInMessage(signIn.error)}
                isPending={isSigningIn}
                isLocked={social.pendingProvider !== null}
                onSubmit={handleSignIn}
            />
            <Button asChild variant='ghost' size='lg'>
                <Link href={SIGNUP_PATH}>{t('toSignup')}</Link>
            </Button>
            <div className='flex items-center gap-3'>
                <Separator className='flex-1' />
                <Typography variant='muted' asChild>
                    <span>{t('socialDivider')}</span>
                </Typography>
                <Separator className='flex-1' />
            </div>
            {socialMessage === null || !isSocialMessageShown ? null : (
                <ActionAlert
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={t('loginFailed')}
                    description={socialMessage}
                    className='px-4 py-3.5'
                />
            )}
            <SocialSignInButtons
                providers={PROVIDERS}
                pendingProvider={social.pendingProvider}
                labels={{
                    providers: {
                        github: t('socialContinue', { provider: 'GitHub' }),
                        google: t('socialContinue', { provider: 'Google' }),
                    },
                    pending: t('socialRedirecting'),
                }}
                emphasis='outline'
                layout='columns'
                isLocked={isSigningIn}
                onSignIn={(requested) => {
                    const provider = PROVIDERS.find((candidate) => candidate === requested)
                    if (provider === undefined) return
                    resetSignIn()
                    void social.signIn({ provider, nextPath })
                }}
            />
            <Typography variant='muted'>{t('socialHint')}</Typography>
            <Typography variant='muted'>
                {t.rich('guideHint', {
                    guide: (chunks) => (
                        <Link href={GUIDE_PATH} className='text-foreground underline underline-offset-2'>
                            {chunks}
                        </Link>
                    ),
                })}
            </Typography>
        </div>
    )
}
