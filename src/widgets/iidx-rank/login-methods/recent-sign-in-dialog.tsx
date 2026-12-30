'use client'

import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import { getAuthErrorKey } from '@entities/auth/auth-error'
import { RecentSignInDialog as HubRecentSignInDialog } from '@features/auth/recent-sign-in-dialog'

type RecentSignInDialogProps = Pick<ComponentProps<typeof HubRecentSignInDialog>, 'open' | 'onOpenChange'>

export const RecentSignInDialog: FC<RecentSignInDialogProps> = (props) => {
    const t = useTranslations()

    return (
        <HubRecentSignInDialog
            {...props}
            title={t('account.recentSignInTitle')}
            description={t('account.recentSignInDescription')}
            buttonLabels={{
                providers: {
                    github: t('auth.socialContinue', { provider: t('auth.providerGithub') }),
                    google: t('auth.socialContinue', { provider: t('auth.providerGoogle') }),
                },
                pending: t('auth.socialRedirecting'),
            }}
            getFailureMessage={(failure) => t(getAuthErrorKey(failure))}
        />
    )
}
