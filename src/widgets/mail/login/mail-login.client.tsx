'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

export type MailLoginProps = Pick<SocialLoginPanelProps, 'user' | 'errorMessage'>

const MAIL_PATH = '/mail'
const PROVIDER = 'github'

export const MailLogin: FC<MailLoginProps> = ({ user, errorMessage }) => {
    const t = useTranslations('auth')
    const locale = useLocale()

    return (
        <SocialLoginPanel
            locale={locale}
            user={user}
            nextPath={MAIL_PATH}
            backPath={user ? MAIL_PATH : null}
            providers={[PROVIDER]}
            errorMessage={errorMessage}
            failedProvider={errorMessage === null ? null : PROVIDER}
            description={t('loginDescription')}
            featureTitle={t('featureTitle')}
            features={[
                { title: t('featureAccountsTitle'), description: t('featureAccountsDescription') },
                { title: t('featureSearchTitle'), description: t('featureSearchDescription') },
                { title: t('featureAiTitle'), description: t('featureAiDescription') },
            ]}
        />
    )
}
