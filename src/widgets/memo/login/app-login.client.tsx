'use client'

import { useMutation } from '@tanstack/react-query'
import { AppWindow } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { createAppCode } from '@entities/auth/app-code.api'
import { APP_LOGIN_CALLBACK, LOGIN_PROVIDERS } from '@shared/memo/constants/site'
import { BusyButton } from '@shared/ui/busy-button'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'
import { useLoginFeatures } from '@widgets/memo/login/use-login-features'

type AppLoginProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath' | 'failedProvider' | 'initialProvider' | 'errorMessage'> & {
    challenge: string
}

/** Signs in the app that has opened this page. The user sees with which account before the app gets anything. */
export const AppLogin: FC<AppLoginProps> = ({ challenge, errorMessage, ...props }) => {
    const t = useTranslations('memo.appLogin')
    const locale = useLocale()
    const features = useLoginFeatures()
    const { mutate, isPending, isError } = useMutation({
        mutationFn: () => createAppCode(challenge),
        onSuccess: ({ code }) => {
            const address = `${APP_LOGIN_CALLBACK}?${new URLSearchParams({ code })}`
            window.location.assign(address)
        },
    })

    return (
        <SocialLoginPanel
            {...props}
            locale={locale}
            backPath={null}
            providers={LOGIN_PROVIDERS}
            errorMessage={isError ? t('failed') : errorMessage}
            title={t('title')}
            description={t('description')}
            signedInHint={t('hint')}
            signedInAction={
                <BusyButton type='button' size='lg' isBusy={isPending} icon={<AppWindow aria-hidden='true' />} onClick={() => mutate()}>
                    {t('open')}
                </BusyButton>
            }
            {...features}
        />
    )
}
