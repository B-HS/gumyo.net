'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState, type FC } from 'react'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { Separator } from '@sharpening/core/components/separator'
import { Typography } from '@sharpening/core/components/typography'
import { type AuthFailure, getAuthErrorKey, getSocialAuthErrorKey } from '@entities/auth/auth-error'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { authClient } from '@entities/trip/auth/auth-client'
import { loginSchema, type LoginValues } from '@entities/trip/auth/auth.validate'
import { LoginForm } from '@features/auth/login-form'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import type { SocialProvider } from '@shared/constants/auth'
import { getPathname, Link } from '@shared/i18n/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import type { TripSocialProvider } from '@shared/trip/constants/auth'
import { HOME_PATH, LOGIN_PATH } from '@shared/trip/constants/route'
import { translateMessage } from '@shared/trip/lib/message-key'

export type LoginWidgetProps = {
    /** Public path with its locale prefix, already checked with `resolveNextPath`. */
    nextPath: string
    /** `error` value of the address, which a failed social sign-in adds. */
    socialErrorCode: string | null
    socialProviders: readonly TripSocialProvider[]
}

const createLoginFormSchema = (translate: (message: string) => string) =>
    z.object({ identifier: z.string().trim(), password: z.string() }).superRefine((values, context) => {
        loginSchema
            .safeParse(values)
            .error?.issues.forEach(({ path, message }) => context.addIssue({ code: 'custom', path, message: translate(message) }))
    })

const signIn = async ({ identifier, password }: LoginValues): Promise<AuthFailure | null> => {
    try {
        const { error } = identifier.includes('@')
            ? await authClient.signIn.email({ email: identifier, password })
            : await authClient.signIn.username({ username: identifier, password })
        return error ? { kind: 'response', code: error.code, status: error.status } : null
    } catch {
        return { kind: 'network' }
    }
}

export const LoginWidget: FC<LoginWidgetProps> = ({ nextPath, socialErrorCode, socialProviders }) => {
    const [isPending, setIsPending] = useState(false)
    const [formFailure, setFormFailure] = useState<AuthFailure | null>(null)
    const [lastMethod, setLastMethod] = useState<'form' | 'social' | null>(null)
    const t = useTranslations()
    const locale = useLocale()
    const router = useRouter()
    const queryClient = useQueryClient()
    const {
        pendingProvider,
        failure: socialFailure,
        signIn: startSocialSignIn,
    } = useSocialSignIn({
        client: authClient,
        getCallbackPath: () => nextPath,
        getErrorPath: () =>
            createLoginHref(nextPath, {
                loginPath: getPathname({ href: LOGIN_PATH, locale }),
                homePath: getPathname({ href: HOME_PATH, locale }),
            }),
    })

    const failure = lastMethod === 'form' ? formFailure : socialFailure
    const returnedErrorKey = lastMethod === null && socialErrorCode !== null ? getSocialAuthErrorKey(socialErrorCode) : null
    const errorKey = failure ? getAuthErrorKey(failure) : returnedErrorKey

    const handleSubmit = async (values: LoginValues) => {
        setLastMethod('form')
        setFormFailure(null)
        setIsPending(true)

        const result = await signIn(values)
        if (result) {
            setFormFailure(result)
            setIsPending(false)
            return
        }

        void queryClient.invalidateQueries()
        router.push(nextPath)
        router.refresh()
    }

    const handleSocialSignIn = (provider: SocialProvider) => {
        setLastMethod('social')
        void startSocialSignIn(provider)
    }

    return (
        <>
            {socialProviders.length > 0 ? (
                <>
                    <Typography variant='muted'>
                        {t.rich('auth.login.socialConsent', {
                            terms: (label) => (
                                <Link className='underline' href='/terms'>
                                    {label}
                                </Link>
                            ),
                            privacy: (label) => (
                                <Link className='underline' href='/privacy'>
                                    {label}
                                </Link>
                            ),
                        })}
                    </Typography>
                    <SocialSignInButtons
                        providers={socialProviders}
                        pendingProvider={pendingProvider}
                        labels={{
                            providers: { github: t('auth.login.social.github'), naver: t('auth.login.social.naver') },
                            pending: t('auth.login.submitting'),
                        }}
                        emphasis='outline'
                        layout='columns'
                        isLocked={isPending}
                        onSignIn={handleSocialSignIn}
                    />
                    <div className='flex items-center gap-3 text-2xs text-muted-foreground'>
                        <Separator className='flex-1' />
                        {t('auth.login.or')}
                        <Separator className='flex-1' />
                    </div>
                </>
            ) : null}
            <LoginForm
                schema={createLoginFormSchema((message) => translateMessage(t, message))}
                identifierType='text'
                labels={{
                    identifier: t('auth.login.identifierLabel'),
                    identifierPlaceholder: 'trip@example.com',
                    password: t('auth.login.passwordLabel'),
                    showPassword: t('auth.login.showPassword'),
                    hidePassword: t('auth.login.hidePassword'),
                    submit: t('auth.login.submit'),
                    submitting: t('auth.login.submitting'),
                    signInFailed: t('auth.login.failedTitle'),
                }}
                errorMessage={errorKey && t(errorKey)}
                isPending={isPending}
                isLocked={pendingProvider !== null}
                secondaryAction={
                    <Button asChild variant='outline' size='lg'>
                        <Link href={HOME_PATH}>{t('ui.goHome')}</Link>
                    </Button>
                }
                onSubmit={handleSubmit}
            />
        </>
    )
}
