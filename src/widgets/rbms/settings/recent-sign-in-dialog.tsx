'use client'

import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import { RecentSignInDialog as HubRecentSignInDialog } from '@features/auth/recent-sign-in-dialog'

type RecentSignInDialogProps = Pick<ComponentProps<typeof HubRecentSignInDialog>, 'open' | 'onOpenChange' | 'onCloseAutoFocus'>

export const RecentSignInDialog: FC<RecentSignInDialogProps> = (props) => {
    const t = useTranslations('settings.recentSignIn')

    return (
        <HubRecentSignInDialog
            {...props}
            title={t('title')}
            description={t('description')}
            buttonLabels={{
                providers: { github: t('continueWith', { provider: 'GitHub' }), google: t('continueWith', { provider: 'Google' }) },
                pending: t('redirecting'),
            }}
            getFailureMessage={() => t('failed')}
        />
    )
}
