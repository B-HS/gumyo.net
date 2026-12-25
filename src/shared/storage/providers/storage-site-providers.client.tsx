'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { BARS_HEIGHT_VARIABLE } from '@shared/storage/constants/site'

const createTop = (headerHeight: string) => `calc(var(${headerHeight}) + var(${BARS_HEIGHT_VARIABLE}, 0px) + 0.5rem)`

const TOASTER_OFFSET = {
    offset: { top: createTop('--sp-dim-header-height') },
    mobileOffset: { top: createTop('--sp-dim-header-height-mobile') },
}

export const StorageSiteProviders: FC<PropsWithChildren> = ({ children }) => {
    const t = useTranslations()
    const locale = useLocale()

    return (
        <SiteProviders
            theme={DEFAULT_SITE_THEME}
            hasQuery
            hasTooltip
            toaster={{ containerAriaLabel: t('ui.notifications'), ...TOASTER_OFFSET }}
            sharpening={{ locale, labels: SHARPENING_LABELS[locale] }}>
            {children}
        </SiteProviders>
    )
}
