'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { FieldError } from '@sharpening/core/components/field'
import { type AuthFailure, getAuthErrorKey } from '@entities/auth/auth-error'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import { SOCIAL_PROVIDERS, type SocialProvider } from '@shared/constants/auth'

type HubSignInButtonsProps = {
    messageKey: 'auth.socialContinue' | 'account.linkWith'
    pendingProvider: SocialProvider | null
    failure: AuthFailure | null
    isLocked?: boolean
    onSignIn: (provider: SocialProvider) => void
}

/** The GitHub and Google buttons. `messageKey` words them and takes `{provider}`. */
export const HubSignInButtons: FC<HubSignInButtonsProps> = ({ messageKey, pendingProvider, failure, isLocked, onSignIn }) => {
    const t = useTranslations()

    return (
        <div className='flex flex-col gap-3'>
            <SocialSignInButtons
                providers={SOCIAL_PROVIDERS}
                pendingProvider={pendingProvider}
                labels={{
                    providers: {
                        github: t(messageKey, { provider: t('auth.providerGithub') }),
                        google: t(messageKey, { provider: t('auth.providerGoogle') }),
                    },
                    pending: t('auth.socialRedirecting'),
                }}
                emphasis='outline'
                layout='columns'
                isLocked={isLocked}
                onSignIn={onSignIn}
            />
            <FieldError>{failure && t(getAuthErrorKey(failure))}</FieldError>
        </div>
    )
}
