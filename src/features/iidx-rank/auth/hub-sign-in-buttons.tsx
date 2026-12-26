'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { FieldError } from '@sharpening/core/components/field'
import { type AuthFailure, getAuthErrorKey } from '@entities/auth/auth-error'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import { IIDX_SOCIAL_PROVIDERS, type IidxSocialProvider } from '@shared/iidx-rank/constants/auth'

type HubSignInButtonsProps = {
    messageKey: 'auth.socialContinue' | 'account.linkWith'
    pendingProvider: IidxSocialProvider | null
    failure: AuthFailure | null
    isLocked?: boolean
    onSignIn: (provider: IidxSocialProvider) => void
}

/** The GitHub and Google buttons. `messageKey` words them and takes `{provider}`. */
export const HubSignInButtons: FC<HubSignInButtonsProps> = ({ messageKey, pendingProvider, failure, isLocked, onSignIn }) => {
    const t = useTranslations()

    return (
        <div className='flex flex-col gap-3'>
            <SocialSignInButtons
                providers={IIDX_SOCIAL_PROVIDERS}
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
                onSignIn={(provider) => {
                    const selected = IIDX_SOCIAL_PROVIDERS.find((candidate) => candidate === provider)
                    if (selected) onSignIn(selected)
                }}
            />
            <FieldError>{failure && t(getAuthErrorKey(failure))}</FieldError>
        </div>
    )
}
