'use client'

import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { FieldError } from '@sharpening/core/components/field'
import { Separator } from '@sharpening/core/components/separator'
import { Typography } from '@sharpening/core/components/typography'
import { authClient } from '@entities/auth/auth-client'
import { getAuthErrorKey, type AuthFailure } from '@entities/auth/auth-error'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { LoginForm, type LoginValues } from '@features/auth/login-form'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import { createPasswordSchema } from '@features/iidx-rank/auth/create-password-schema'
import { SignUpForm, type SignUpValues } from '@features/iidx-rank/auth/sign-up-form'
import { Link } from '@shared/i18n/navigation'
import { SOCIAL_SIGN_IN_ERROR } from '@shared/iidx-rank/constants/auth'
import { PRIVACY_PATHNAME } from '@shared/iidx-rank/constants/site'
import { useSocialProviders } from '@shared/iidx-rank/hooks/use-social-providers'
import { mergeSearch } from '@shared/lib/search-params'

type AuthPanelProps = { onSignedIn: () => void }
type AuthRequest = () => Promise<{ error: { code?: string; status: number } | null }>

const createReturnPath = (mark: string | null) => {
    const { pathname, search } = window.location
    const { MARK_PARAM, CODE_PARAM, DESCRIPTION_PARAM } = SOCIAL_SIGN_IN_ERROR

    return `${pathname}${mergeSearch(search, { [CODE_PARAM]: null, [DESCRIPTION_PARAM]: null, [MARK_PARAM]: mark })}`
}

const requestAuth = async (request: AuthRequest): Promise<AuthFailure | null> => {
    try {
        const { error } = await request()
        return error && { kind: 'response', code: error.code, status: error.status }
    } catch {
        return { kind: 'network' }
    }
}

export const AuthPanel: FC<AuthPanelProps> = ({ onSignedIn }) => {
    const [isSigningUp, setIsSigningUp] = useState(false)
    const [isPending, setIsPending] = useState(false)
    const [failure, setFailure] = useState<AuthFailure | null>(null)
    const t = useTranslations()
    const providers = useSocialProviders()
    const social = useSocialSignIn({
        client: authClient,
        getCallbackPath: () => createReturnPath(null),
        getErrorPath: () => createReturnPath(SOCIAL_SIGN_IN_ERROR.MARK),
    })

    const errorMessage = failure && t(getAuthErrorKey(failure))
    const isLocked = social.pendingProvider !== null
    const signInSchema = z.object({
        identifier: z.email({ error: t('auth.emailInvalid') }),
        password: createPasswordSchema({ tooShort: t('auth.passwordTooShort'), tooLong: t('auth.passwordTooLong') }),
    })

    const submit = async (request: AuthRequest, successMessage: string) => {
        setFailure(null)
        setIsPending(true)
        const nextFailure = await requestAuth(request)
        setIsPending(false)

        if (nextFailure) {
            setFailure(nextFailure)
            return
        }

        toast.success(successMessage)
        onSignedIn()
    }

    const handleSignIn = ({ identifier, password }: LoginValues) =>
        void submit(() => authClient.signIn.email({ email: identifier, password }), t('auth.signInSuccess'))

    const handleSignUp = (values: SignUpValues) => void submit(() => authClient.signUp.email(values), t('auth.signUpSuccess'))

    const handleSwitch = () => {
        setFailure(null)
        setIsSigningUp(!isSigningUp)
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>{isSigningUp ? t('auth.signUpTitle') : t('auth.signInTitle')}</DialogTitle>
                <DialogDescription>{isSigningUp ? t('auth.signUpDescription') : t('auth.signInDescription')}</DialogDescription>
            </DialogHeader>
            <div className='flex min-h-0 flex-col gap-4 overflow-y-auto p-4'>
                {providers.length === 0 ? null : (
                    <div className='flex flex-col gap-3'>
                        <SocialSignInButtons
                            providers={providers}
                            pendingProvider={social.pendingProvider}
                            labels={{
                                providers: {
                                    github: t('auth.socialContinue', { provider: t('auth.providerGithub') }),
                                    naver: t('auth.socialContinue', { provider: t('auth.providerNaver') }),
                                },
                                pending: t('auth.socialRedirecting'),
                            }}
                            emphasis='outline'
                            layout='columns'
                            isLocked={isPending}
                            onSignIn={(provider) => void social.signIn(provider)}
                        />
                        <FieldError>{social.failure && t(getAuthErrorKey(social.failure))}</FieldError>
                        <div className='flex items-center gap-3'>
                            <Separator className='flex-1' />
                            <Typography variant='muted' asChild>
                                <span>{t('auth.socialDivider')}</span>
                            </Typography>
                            <Separator className='flex-1' />
                        </div>
                    </div>
                )}
                {isSigningUp ? (
                    <SignUpForm errorMessage={errorMessage} isPending={isPending} isLocked={isLocked} onSubmit={handleSignUp} />
                ) : (
                    <LoginForm
                        schema={signInSchema}
                        identifierType='email'
                        labels={{
                            identifier: t('auth.emailLabel'),
                            password: t('auth.passwordLabel'),
                            showPassword: t('auth.showPassword'),
                            hidePassword: t('auth.hidePassword'),
                            submit: t('auth.submitSignIn'),
                            submitting: t('auth.signingIn'),
                            signInFailed: t('auth.signInFailed'),
                        }}
                        errorMessage={errorMessage}
                        isPending={isPending}
                        isLocked={isLocked}
                        onSubmit={handleSignIn}
                    />
                )}
                <Button type='button' variant='ghost' size='lg' disabled={isPending || isLocked} onClick={handleSwitch}>
                    {isSigningUp ? t('auth.switchToSignIn') : t('auth.switchToSignUp')}
                </Button>
                <Button variant='link' asChild className='h-auto self-center p-0 text-muted-foreground'>
                    <Link href={PRIVACY_PATHNAME} target='_blank'>
                        {t('auth.privacyLink')}
                    </Link>
                </Button>
            </div>
        </>
    )
}
