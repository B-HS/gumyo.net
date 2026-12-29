'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { isRetryLaterError } from '@shared/api/api-error'
import { INVITE_PATH, LOGIN_PROVIDERS } from '@shared/memo/constants/site'
import { keepInviteToken } from '@shared/memo/lib/invite-address'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

type MemoLoginProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath' | 'failedProvider'> & { hasFailed: boolean }

const EYEBROW = 'AUTH'

export const MemoLogin: FC<MemoLoginProps> = ({ hasFailed, failedProvider, ...props }) => {
    const t = useTranslations('memo')
    const isInvited = props.nextPath === INVITE_PATH

    useEffect(() => {
        if (isInvited) keepInviteToken()
    }, [isInvited])

    return (
        <SocialLoginPanel
            {...props}
            backPath={null}
            providers={LOGIN_PROVIDERS}
            errorMessage={hasFailed ? t('tryAgainLater') : null}
            failedProvider={hasFailed ? failedProvider : null}
            getRefusalMessage={(refusal) => (isRetryLaterError(refusal) ? t('tryAgainLater') : undefined)}
            labels={{
                eyebrow: EYEBROW,
                accountLabel: t('loginAccount'),
                title: t('loginTitle'),
                description: t('loginDescription'),
                providers: { github: t('continueWithGithub'), google: t('continueWithGoogle') },
                pending: t('signInPending'),
                signInFailed: t('signInFailed'),
                networkFailed: t('errorNetwork'),
                tryAgainLater: t('tryAgainLater'),
                retry: t('retry'),
                signedIn: t.raw('signedIn'),
                back: t('back'),
                signOut: t('logout'),
                signingOut: t('signingOut'),
                signOutFailed: t('signOutFailed'),
            }}
            featureTitle={t('features')}
            features={[
                { title: t('featureFolderTitle'), description: t('featureFolderDescription') },
                { title: t('featureOfflineTitle'), description: t('featureOfflineDescription') },
                { title: t('featureDeviceTitle'), description: t('featureDeviceDescription') },
                { title: t('featureTrashTitle'), description: t('featureTrashDescription') },
            ]}
        />
    )
}
