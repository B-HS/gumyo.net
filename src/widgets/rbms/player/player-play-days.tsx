'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { playerPlayDaysQueryOptions } from '@entities/rbms/player/player.query-options'
import type { PlayerPlayDay } from '@entities/rbms/player/player.schema'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { PlayDayChart } from '@features/rbms/play-days/play-day-chart'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { formatDateOnly } from '@shared/lib/date-only'
import { formatHoursMinutes } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { LoadingRegion } from '@shared/ui/loading-region'

export type PlayerPlayDaysProps = { playerId: string; nextFocusRef: RefObject<HTMLElement | null> }

export const PlayerPlayDays: FC<PlayerPlayDaysProps> = ({ playerId, nextFocusRef }) => {
    const t = useTranslations('browse.player.playDays')
    const { data: playDays, isError, isFetching, refetch } = useQuery(playerPlayDaysQueryOptions(playerId))

    if (!playDays)
        return isError ? (
            <RbmsLoadError title={t('loadError')} isRetrying={isFetching} nextFocusRef={nextFocusRef} onRetry={refetch} />
        ) : (
            <LoadingRegion label={t('loading')} className='p-3.5'>
                <Skeleton className='h-28' />
            </LoadingRegion>
        )

    const dayCount = playDays.days.length

    if (playDays.total_plays === 0) return <EmptyState size='section' title={t('empty', { days: dayCount })} />

    const columns: DataTableColumn<PlayerPlayDay>[] = [
        { key: 'date', label: t('columnDate'), isFlexible: true, isMono: true, renderCell: ({ date }) => formatDateOnly(date) },
        { key: 'plays', label: t('columnPlays'), width: 112, align: 'end', isMono: true, renderCell: ({ plays }) => formatCount(plays) },
        { key: 'time', label: t('columnTime'), width: 128, align: 'end', isMono: true, renderCell: ({ play_ms }) => formatHoursMinutes(play_ms) },
    ]

    return (
        <>
            <div className='flex min-w-0 flex-col gap-3 border-b border-border p-3.5'>
                <PlayDayChart
                    days={playDays.days.map(({ date, play_ms }) => ({
                        date: formatDateOnly(date),
                        playMs: play_ms,
                        label: t('barLabel', { date: formatDateOnly(date), time: formatHoursMinutes(play_ms) }),
                    }))}
                    listLabel={t('chartLabel', { days: dayCount })}
                />
                <p className='text-xs leading-normal font-medium tabular-nums'>
                    {t('total', { days: dayCount, time: formatHoursMinutes(playDays.total_ms) })}
                </p>
            </div>
            <DataTable
                label={t('title')}
                columns={columns}
                rows={playDays.days.filter(({ plays }) => plays > 0).toReversed()}
                getRowKey={({ date }) => date}
            />
            <SectionFootnote>{t('note')}</SectionFootnote>
        </>
    )
}
