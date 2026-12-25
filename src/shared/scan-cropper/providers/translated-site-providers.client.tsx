'use client'

import { useLocale } from 'next-intl'
import type { FC } from 'react'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { SiteProviders, type SiteProvidersProps } from '@shared/providers/site-providers.client'

type TranslatedSiteProvidersProps = Pick<SiteProvidersProps, 'theme' | 'children'>

export const TranslatedSiteProviders: FC<TranslatedSiteProvidersProps> = ({ theme, children }) => {
    const locale = useLocale()

    return (
        <SiteProviders theme={theme} hasTooltip toaster={{}} sharpening={{ locale, labels: SHARPENING_LABELS[locale] }}>
            {children}
        </SiteProviders>
    )
}
