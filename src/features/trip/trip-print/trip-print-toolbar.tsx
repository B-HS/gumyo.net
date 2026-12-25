'use client'

import { ArrowLeft, Printer } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { getPathname } from '@shared/i18n/navigation'
import { BarButton } from '@shared/ui/bar-button'
import { SiteHeader } from '@shared/ui/site-header'

export type TripPrintToolbarProps = { backHref: string }

/** The way back loads the whole page, because the `@page` rule of the print styles would stay after a client navigation. */
export const TripPrintToolbar: FC<TripPrintToolbarProps> = ({ backHref }) => {
    const t = useTranslations('tripPrint')
    const locale = useLocale()

    return (
        <SiteHeader
            brand={<BarButton label={t('back')} icon={<ArrowLeft />} line='end' href={getPathname({ href: backHref, locale })} linkComponent='a' />}
            end={<BarButton label={t('print')} icon={<Printer />} tone='primary' onClick={() => window.print()} />}
        />
    )
}
