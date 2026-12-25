import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { CatalogSource } from '@entities/iidx-rank/catalog/catalog.dto'
import { SourceDate } from '@features/iidx-rank/catalog-source-summary/source-date'
import { CountText } from '@shared/ui/count-text'
import { FactList } from '@shared/ui/fact-list'
import { FactTiles } from '@shared/ui/fact-tiles'

export type CatalogSourceSummaryProps = {
    source: Pick<CatalogSource, 'chartCount' | 'updatedAt' | 'fetchedAt'>
    versionCount: number
}

/** Numbers and dates of the source table. The cells draw their own padding, so the panel around them has none. */
export const CatalogSourceSummary: FC<CatalogSourceSummaryProps> = ({ source, versionCount }) => {
    const t = useTranslations()

    return (
        <div data-slot='catalog-source-summary' className='flex min-h-0 min-w-0 flex-1 flex-col justify-between bg-card'>
            <FactTiles size='key' items={[{ id: 'charts', label: t('checker.sourceCount'), value: <CountText value={source.chartCount} /> }]} />
            <div className='border-t border-border'>
                <FactList
                    items={[
                        { id: 'versions', label: t('home.versionCount'), value: <CountText value={versionCount} /> },
                        { id: 'updated', label: t('checker.sourceUpdatedAt'), value: <SourceDate value={source.updatedAt} /> },
                        { id: 'fetched', label: t('checker.sourceFetchedAt'), value: <SourceDate value={source.fetchedAt} format='dateTime' /> },
                    ]}
                />
            </div>
        </div>
    )
}
