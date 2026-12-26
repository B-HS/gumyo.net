import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TableSnapshotSummary } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { formatKstDateTime } from '@shared/lib/date'
import { ExternalAnchor } from '@shared/ui/external-anchor'

export type TableSourceAttributionProps = { source: NonNullable<TableSnapshotSummary['source']> }

const DATA_HASH_PREVIEW_LENGTH = 12

const formatEpochTime = (value: number) => formatKstDateTime(new Date(value).toISOString())

/** Where a copied table comes from and when the server read it. */
export const TableSourceAttribution: FC<TableSourceAttributionProps> = ({ source }) => {
    const t = useTranslations('pages.table')

    return (
        <section
            data-slot='table-source-attribution'
            aria-label={t('source.ariaLabel')}
            className='flex flex-col gap-1 border-b border-border bg-card px-3.5 py-2 text-xs leading-5 break-keep'>
            <p>
                {t('source.label')} <span className='font-medium'>{source.name}</span>({source.maker}) ·{' '}
                <ExternalAnchor
                    href={source.page_url}
                    newTabHint={` (${t('externalLink')})`}
                    className='inline-flex items-center gap-0.5 underline underline-offset-2 hover:no-underline [&_svg]:size-3'>
                    {t('source.originalTable')}
                </ExternalAnchor>
            </p>
            <p className='text-muted-foreground tabular-nums'>
                {t('source.fetchedAt', { date: formatEpochTime(source.fetched_at) })} ·{' '}
                {t('source.checkedAt', { date: formatEpochTime(source.checked_at) })} · SHA-256{' '}
                <code className='font-mono'>{source.data_sha256.slice(0, DATA_HASH_PREVIEW_LENGTH)}</code>
            </p>
        </section>
    )
}
