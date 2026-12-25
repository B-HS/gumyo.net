'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { SiteProviders } from '@shared/providers/site-providers.client'

export const StorageSiteProviders: FC<PropsWithChildren> = ({ children }) => {
    const t = useTranslations()
    const locale = useLocale()

    return (
        <SiteProviders
            theme={DEFAULT_SITE_THEME}
            hasQuery
            hasTooltip
            toaster={{ containerAriaLabel: t('ui.notifications') }}
            sharpening={{ locale, labels: SHARPENING_LABELS[locale] }}>
            {children}
        </SiteProviders>
    )
}
