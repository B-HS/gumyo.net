import { useTranslations } from 'next-intl'
import type { FC, MouseEvent } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import type { TableSnapshotEntry, TableSnapshotRecord } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { LampStrip } from '@features/rbms/lamp/lamp-strip'
import { DjRankText } from '@features/rbms/score/dj-rank-text'
import { lampLabel } from '@shared/rbms/constants/clear-lamp'
import { SCRATCH_AUTO_BADGE_LABEL } from '@shared/rbms/constants/scratch-auto'
import { getDjRank } from '@shared/rbms/lib/dj-rank'
import { getMaxExScore } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'

export type TableChartCardProps = {
    entry: TableSnapshotEntry
    symbol: string
    record: TableSnapshotRecord | undefined
    isRecordPending: boolean
    onOpen: (entry: TableSnapshotEntry, trigger: HTMLButtonElement) => void
}

const NAME_SEPARATOR = ' · '

export const TableChartCard: FC<TableChartCardProps> = ({ entry, symbol, record, isRecordPending, onOpen }) => {
    const t = useTranslations('pages')

    const lamp = record?.clear ?? 'NoPlay'
    const title = entry.title || t('table.chartCard.untitled')
    const name = [
        title,
        entry.artist,
        `${symbol}${entry.level}`,
        lampLabel(lamp, record?.assist_grade),
        record && getDjRank(record.ex_score, getMaxExScore(record.total_notes)),
        record?.scratch_auto && t('scratchAuto.badgeTitle'),
    ]

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => onOpen(entry, event.currentTarget)

    return (
        <button
            type='button'
            data-slot='table-chart-card'
            aria-haspopup='dialog'
            aria-label={name.filter(Boolean).join(NAME_SEPARATOR)}
            onClick={handleClick}
            className='flex h-14 w-full min-w-0 bg-card text-start transition-colors outline-none hover:bg-[color-mix(in_oklab,var(--sp-muted)_60%,var(--sp-card))] focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
            <LampStrip lamp={isRecordPending ? 'NoPlay' : lamp} assistGrade={record?.assist_grade} />
            <span className='flex min-w-0 flex-1 flex-col justify-between gap-0.5 py-1.5 ps-2 pe-1.5'>
                <span className={cn('line-clamp-2 text-2xs leading-tight font-medium wrap-anywhere', !entry.title && 'text-muted-foreground')}>
                    {title}
                </span>
                <span className='flex min-w-0 items-center gap-1 text-2xs leading-tight text-muted-foreground'>
                    <span className='min-w-0 flex-1 truncate'>{entry.artist}</span>
                    {isRecordPending ? <Skeleton className='h-3 w-10 shrink-0' /> : null}
                    {!isRecordPending && record ? (
                        <span className='flex shrink-0 items-baseline gap-1 tabular-nums'>
                            <span>{formatCount(record.ex_score)}</span>
                            <DjRankText exScore={record.ex_score} totalNotes={record.total_notes} />
                            {record.scratch_auto ? <span>{SCRATCH_AUTO_BADGE_LABEL}</span> : null}
                        </span>
                    ) : null}
                </span>
            </span>
        </button>
    )
}
