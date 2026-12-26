'use client'

import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useHubSignIn } from '@entities/auth/use-hub-sign-in'
import { getReturnedErrorKey, getStartErrorKey } from '@entities/trip/auth/sign-in-error'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import type { SocialProvider } from '@shared/constants/auth'
import { Link } from '@shared/i18n/navigation'
import { TRIP_SOCIAL_PROVIDERS } from '@shared/trip/constants/auth'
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
    const { pendingProvider, failure, signIn } = useHubSignIn()

    const returnedErrorKey = returnedErrorCode === null ? null : getReturnedErrorKey(returnedErrorCode)
    const errorKey = failure === null ? returnedErrorKey : getStartErrorKey(failure)

    const handleSignIn = (requested: SocialProvider) => {
        const provider = TRIP_SOCIAL_PROVIDERS.find((candidate) => candidate === requested)
        if (provider !== undefined) void signIn({ provider, nextPath })
    }

    return (
        <>
            {errorKey === null || pendingProvider !== null ? null : (
                <ActionAlert
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={t('auth.login.failedTitle')}
                    description={t(errorKey)}
                    className='px-4 py-3.5'
                />
            )}
            <SocialSignInButtons
                providers={TRIP_SOCIAL_PROVIDERS}
                pendingProvider={pendingProvider}
                labels={{
                    providers: { github: t('auth.login.social.github'), google: t('auth.login.social.google') },
                    pending: t('auth.login.submitting'),
                }}
                emphasis='outline'
                layout='columns'
                onSignIn={handleSignIn}
            />
            <Button asChild variant='outline' size='lg'>
                <Link href={HOME_PATH}>{t('ui.goHome')}</Link>
            </Button>
        </>
    )
}
