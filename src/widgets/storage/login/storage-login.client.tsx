'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { getDriveErrorMessage } from '@entities/drive/drive.error'
import { LOGIN_PROVIDERS } from '@shared/storage/constants/site'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

export type StorageLoginProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath' | 'backPath' | 'failedProvider'> & { hasFailed: boolean }

const FEATURE_KEYS = [
    { title: 'featureUnlimitedTitle', description: 'featureUnlimitedDesc' },
    { title: 'featurePrivacyTitle', description: 'featurePrivacyDesc' },
    { title: 'featureSpeedTitle', description: 'featureSpeedDesc' },
    { title: 'featureFolderTitle', description: 'featureFolderDesc' },
    { title: 'featureSortTitle', description: 'featureSortDesc' },
    { title: 'featureMobileTitle', description: 'featureMobileDesc' },
] as const

export const StorageLogin: FC<StorageLoginProps> = ({ hasFailed, failedProvider, ...props }) => {
    const t = useTranslations()

    return (
        <SocialLoginPanel
            {...props}
            providers={LOGIN_PROVIDERS}
            errorMessage={hasFailed ? t('tryAgainLater') : null}
            failedProvider={hasFailed ? failedProvider : null}
            getRefusalMessage={(refusal) => getDriveErrorMessage(refusal, (key, wait) => t(key, wait))}
            labels={{
                eyebrow: 'AUTH',
                accountLabel: t('loginAccountType'),
                title: t('login'),
                description: t('loginSubtitle'),
                providers: { github: t('continueWithGithub'), google: t('continueWithGoogle') },
                pending: t('signInPending'),
                signInFailed: t('signInFailed'),
                networkFailed: t('errorNetwork'),
                tryAgainLater: t('tryAgainLater'),
                retry: t('retry'),
                signedIn: t.raw('signedInAs'),
                back: t('goBack'),
                signOut: t('logout'),
                signingOut: t('signingOut'),
                signOutFailed: t('signOutFailed'),
            }}
            featureTitle={t('featuresSectionTitle')}
            features={FEATURE_KEYS.map(({ title, description }) => ({ title: t(title), description: t(description) }))}
        />
    )
}
