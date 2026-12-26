import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { ChartMeta, ChartTableListing } from '@entities/rbms/chart/chart.schema'
import { Link } from '@shared/i18n/navigation'
import { getTablePath } from '@shared/rbms/constants/route'
import { formatBpmRange, formatChartTitle, formatHash } from '@shared/rbms/lib/format'
import { getLevelAnchorId } from '@shared/rbms/lib/level-anchor-id'
import { CopyButton } from '@shared/ui/copy-button'
import { formatCount } from '@shared/ui/format-count'
import { LinkPending } from '@shared/ui/link-pending'

export type ChartOverviewProps = { chart: ChartMeta; tables: readonly ChartTableListing[] }

const MISSING = '—'
const DEFAULT_LONG_NOTE = 'LN'
const LONG_NOTE_BY_TYPE = new Map([
    [0, DEFAULT_LONG_NOTE],
    [1, 'CN'],
    [2, 'HCN'],
])

/** Names a chart in full, with the tables that list it, its numbers and its hashes. */
export const ChartOverview: FC<ChartOverviewProps> = ({ chart, tables }) => {
    const t = useTranslations('browse.chart')
    const tShared = useTranslations('pages.shared')
    const tCopy = useTranslations('pages.copyButton')

    const facts = [
        { label: t('meta.mode'), value: chart.mode },
        { label: t('meta.level'), value: chart.level ?? MISSING },
        { label: t('meta.notes'), value: formatCount(chart.notes) },
        { label: 'BPM', value: formatBpmRange(chart.minbpm, chart.maxbpm) },
        { label: 'TOTAL', value: chart.total ?? MISSING },
        { label: t('meta.longNote'), value: LONG_NOTE_BY_TYPE.get(chart.lntype) ?? DEFAULT_LONG_NOTE },
    ]
    const hashes = [
        { name: 'md5', value: chart.md5, copyLabel: t('copyMd5') },
        { name: 'sha256', value: chart.sha256, copyLabel: t('copySha256') },
    ]
    const credit = [chart.subtitle, chart.artist].filter(Boolean).join(' · ')

    return (
        <div data-slot='chart-overview' className='flex flex-col gap-2 border-b border-border bg-card p-3.5'>
            <Typography asChild variant='h1' className={cn('wrap-anywhere', !chart.title.trim() && 'text-muted-foreground')}>
                <p>{formatChartTitle(chart, tShared('untitled'))}</p>
            </Typography>
            {credit ? (
                <Typography variant='muted' className='wrap-anywhere'>
                    {credit}
                </Typography>
            ) : null}
            {tables.length > 0 ? (
                <ul aria-label={t('membershipsLabel')} className='flex flex-wrap gap-1'>
                    {tables.map(({ table_id: tableId, name, symbol, level, level_index: levelIndex }) => (
                        <li key={`${tableId}-${level}`} className='flex min-w-0'>
                            <Link
                                href={`${getTablePath(tableId)}#${getLevelAnchorId(level, levelIndex)}`}
                                aria-label={t('membershipLink', { name, level: `${symbol}${level}` })}
                                className='flex min-w-0 outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring'>
                                <Badge variant='outline' className='h-6 min-w-0'>
                                    <span className='font-semibold'>
                                        {symbol}
                                        {level}
                                    </span>
                                    <span className='truncate leading-normal text-muted-foreground'>{name}</span>
                                </Badge>
                                <LinkPending />
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : null}
            <dl className='flex flex-wrap gap-x-4 gap-y-1 text-xs'>
                {facts.map(({ label, value }) => (
                    <div key={label} className='flex gap-1.5'>
                        <dt className='text-muted-foreground'>{label}</dt>
                        <dd className='tabular-nums'>{value}</dd>
                    </div>
                ))}
            </dl>
            <dl className='flex flex-wrap gap-x-4 gap-y-1 text-xs'>
                {hashes.map(({ name, value, copyLabel }) => (
                    <div key={name} className='flex items-center gap-1.5'>
                        <dt className='text-muted-foreground'>{name}</dt>
                        <dd className='flex items-center gap-1.5'>
                            <span className='font-mono text-2xs'>{formatHash(value)}</span>
                            <CopyButton
                                text={value}
                                label=''
                                aria-label={copyLabel}
                                size='icon-xs'
                                messages={{ success: tCopy('copied'), error: tCopy('failed') }}
                            />
                        </dd>
                    </div>
                ))}
            </dl>
        </div>
    )
}
