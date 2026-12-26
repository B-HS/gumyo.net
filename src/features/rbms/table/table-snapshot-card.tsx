import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import type { TableSnapshotSummary } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { type LampCount, LampStackBar } from '@features/rbms/lamp/lamp-stack-bar'
import { Link } from '@shared/i18n/navigation'
import { toPercent } from '@shared/lib/math'
import { formatCount } from '@shared/ui/format-count'
import { LinkPending } from '@shared/ui/link-pending'
import { LIST_ROW_LINK_CLASS, LIST_ROW_SLOT_CLASS } from '@shared/ui/list-row-link.constant'

export type TableSnapshotCardProps = {
    table: TableSnapshotSummary
    progress: { lamps: readonly LampCount[]; played: number } | null
    isProgressPending: boolean
    /** Said in place of the progress while there is none. */
    progressNote: string
    action: ReactNode
    note?: string
}

/** Row of a `RowList` for one of the tables that come with the server. It opens the table wherever it is pressed. */
export const TableSnapshotCard: FC<TableSnapshotCardProps> = ({ table, progress, isProgressPending, progressNote, action, note }) => {
    const t = useTranslations('pages')

    const firstLevel = table.levels[0]?.level
    const lastLevel = table.levels.at(-1)?.level
    const summary = [
        t('shared.songCount', { count: table.entry_count }),
        firstLevel !== undefined && lastLevel !== undefined && `${table.symbol}${firstLevel} ~ ${table.symbol}${lastLevel}`,
        t('table.snapshotCard.levelCount', { count: table.level_count }),
        t('table.snapshotCard.updated', { date: table.last_update }),
    ]

    return (
        <li
            data-slot='table-snapshot-card'
            className='relative flex min-w-0 flex-col gap-3 border-b border-border px-3.5 py-3 transition-colors hover:bg-muted/45 sm:flex-row sm:items-center'>
            <div className='flex min-w-0 flex-1 items-center gap-3'>
                <span aria-hidden='true' className='flex size-12 shrink-0 items-center justify-center bg-muted text-xl font-semibold'>
                    {table.symbol}
                </span>
                <div className='flex min-w-0 flex-col gap-1'>
                    <h3 className='min-w-0 text-sm font-semibold'>
                        <Link href={table.standard_paths.page} className={cn('flex items-center gap-1', LIST_ROW_LINK_CLASS)}>
                            <span className='truncate leading-normal'>{table.name}</span>
                            <ChevronRight aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                            <LinkPending />
                        </Link>
                    </h3>
                    <p className='text-xs text-muted-foreground tabular-nums'>{summary.filter(Boolean).join(' · ')}</p>
                    {note ? <p className='text-2xs leading-4 text-muted-foreground'>{note}</p> : null}
                </div>
            </div>
            <div className='flex min-w-0 items-center gap-3 sm:w-72 sm:shrink-0'>
                <div className='flex min-w-0 flex-1 flex-col gap-1'>
                    {progress ? (
                        <>
                            <LampStackBar lamps={progress.lamps} />
                            <span className='text-xs text-muted-foreground tabular-nums'>
                                <span className='font-medium text-foreground'>{formatCount(progress.played)}</span> / {formatCount(table.entry_count)}{' '}
                                {t('table.snapshotCard.played')} · {Math.round(toPercent(progress.played, table.entry_count))}%
                            </span>
                        </>
                    ) : null}
                    {!progress && isProgressPending ? (
                        <>
                            <Skeleton className='h-3 w-full' />
                            <Skeleton className='h-3 w-24' />
                        </>
                    ) : null}
                    {!progress && !isProgressPending ? <span className='text-xs text-muted-foreground'>{progressNote}</span> : null}
                </div>
                <div className={cn('shrink-0', LIST_ROW_SLOT_CLASS)}>{action}</div>
            </div>
        </li>
    )
}
