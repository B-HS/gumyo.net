'use client'

import { TriangleAlert } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { useHubSignIn } from '@entities/auth/use-hub-sign-in'
import { getStartErrorKey } from '@entities/trip/auth/sign-in-error'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import { SOCIAL_PROVIDERS } from '@shared/constants/auth'
import { Link } from '@shared/i18n/navigation'
import { HOME_PATH } from '@shared/trip/constants/route'
import { ActionAlert } from '@shared/ui/action-alert'

export type LoginWidgetProps = {
    /** Public path with its locale prefix that the sign-in ends on. */
    nextPath: string
    /** `error` value of the address, which a failed sign-in adds. */
    returnedErrorCode: string | null
}

export const LoginWidget: FC<LoginWidgetProps> = ({ nextPath, returnedErrorCode }) => {
    const t = useTranslations()
    const locale = useLocale()
    const { pendingProvider, failure, signIn } = useHubSignIn()

    const returnedMessage = returnedErrorCode === null ? null : getSignInReasonMessage(returnedErrorCode, locale)
    const errorMessage = failure === null ? returnedMessage : t(getStartErrorKey(failure))

    return (
        <>
            {errorMessage === null || pendingProvider !== null ? null : (
                <ActionAlert
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={t('auth.login.failedTitle')}
                    description={errorMessage}
                    className='px-4 py-3.5'
                />
            )}
            <SocialSignInButtons
                providers={SOCIAL_PROVIDERS}
                pendingProvider={pendingProvider}
                labels={{
                    providers: { github: t('auth.login.social.github'), google: t('auth.login.social.google') },
                    pending: t('auth.login.submitting'),
                }}
                emphasis='outline'
                layout='columns'
                onSignIn={(provider) => void signIn({ provider, nextPath })}
            />
            <Button asChild variant='outline' size='lg'>
                <Link href={HOME_PATH}>{t('ui.goHome')}</Link>
            </Button>
        </>
    )
}
