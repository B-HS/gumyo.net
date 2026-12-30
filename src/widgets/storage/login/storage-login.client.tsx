'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LOGIN_PROVIDERS } from '@shared/storage/constants/site'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

export type StorageLoginProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath' | 'backPath' | 'failedProvider' | 'errorMessage'>

const FEATURE_KEYS = [
    { title: 'featureUnlimitedTitle', description: 'featureUnlimitedDesc' },
    { title: 'featurePrivacyTitle', description: 'featurePrivacyDesc' },
    { title: 'featureSpeedTitle', description: 'featureSpeedDesc' },
    { title: 'featureFolderTitle', description: 'featureFolderDesc' },
    { title: 'featureSortTitle', description: 'featureSortDesc' },
    { title: 'featureMobileTitle', description: 'featureMobileDesc' },
] as const

export const StorageLogin: FC<StorageLoginProps> = ({ errorMessage, failedProvider, ...props }) => {
    const t = useTranslations()
    const locale = useLocale()

    return (
        <SocialLoginPanel
            {...props}
            locale={locale}
            providers={LOGIN_PROVIDERS}
            errorMessage={errorMessage}
            failedProvider={errorMessage === null ? null : failedProvider}
            description={t('loginSubtitle')}
            featureTitle={t('featuresSectionTitle')}
            features={FEATURE_KEYS.map(({ title, description }) => ({ title: t(title), description: t(description) }))}
        />
    )
}
