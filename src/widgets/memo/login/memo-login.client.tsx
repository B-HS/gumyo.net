'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { INVITE_PATH, LOGIN_PROVIDERS } from '@shared/memo/constants/site'
import { keepInviteToken } from '@shared/memo/lib/invite-address'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'
import { useLoginFeatures } from '@widgets/memo/login/use-login-features'

type MemoLoginProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath' | 'failedProvider' | 'errorMessage'>

export const MemoLogin: FC<MemoLoginProps> = ({ errorMessage, failedProvider, ...props }) => {
    const t = useTranslations('memo')
    const locale = useLocale()
    const features = useLoginFeatures()
    const isInvited = props.nextPath === INVITE_PATH

    useEffect(() => {
        if (isInvited) keepInviteToken()
    }, [isInvited])

    return (
        <SocialLoginPanel
            {...props}
            locale={locale}
            backPath={null}
            providers={LOGIN_PROVIDERS}
            errorMessage={errorMessage}
            failedProvider={errorMessage === null ? null : failedProvider}
            title={t('loginTitle')}
            description={t('loginDescription')}
            {...features}
        />
    )
}
