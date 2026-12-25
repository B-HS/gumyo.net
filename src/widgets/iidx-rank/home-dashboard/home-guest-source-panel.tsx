'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { CatalogSourceSummary } from '@features/iidx-rank/catalog-source-summary/catalog-source-summary'
import { Link } from '@shared/i18n/navigation'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { HomeCatalogPanel } from '@widgets/iidx-rank/home-dashboard/home-catalog-panel'

export const HomeGuestSourcePanel: FC = () => {
    const t = useTranslations('home')

    return (
        <HomeCatalogPanel
            title={t('sourceTitle')}
            contentClassName='p-0'
            end={<SectionMoreLink variant='cell' linkComponent={Link} href='/table' label={t('openTable')} />}>
            {({ source, charts }) => <CatalogSourceSummary source={source} versionCount={new Set(charts.map(({ version }) => version)).size} />}
        </HomeCatalogPanel>
    )
}
