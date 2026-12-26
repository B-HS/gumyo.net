'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { playerStatsQueryOptions } from '@entities/rbms/player/player.query-options'
import { LampDistribution } from '@features/rbms/lamp/lamp-distribution'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { DISPLAY_LAMPS, isSameDisplayLamp } from '@shared/rbms/constants/clear-lamp'
import { formatPercent } from '@shared/rbms/lib/format'
import { FactTiles } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'
import { LoadingRegion } from '@shared/ui/loading-region'
import { Section } from '@shared/ui/section'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { PlayerPlayDays } from '@widgets/rbms/player/player-play-days'

export type PlayerStatsProps = { playerId: string }

type StatsMode = 'lamp' | 'play-days'

const PLAYED_LAMPS = DISPLAY_LAMPS.filter(({ lamp }) => lamp !== 'NoPlay').toReversed()

export const PlayerStats: FC<PlayerStatsProps> = ({ playerId }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const [mode, setMode] = useState<StatsMode>('lamp')
    const t = useTranslations('browse.player')
    const { data: stats, isError, isFetching, refetch } = useQuery(playerStatsQueryOptions(playerId))

    const renderContent = () => {
        if (!stats)
            return (
                <Section title={t('stats.lampTitle')}>
                    {isError ? (
                        <RbmsLoadError title={t('stats.loadError')} isRetrying={isFetching} nextFocusRef={contentRef} onRetry={refetch} />
                    ) : (
                        <LoadingRegion label={t('stats.loading')} className='p-3.5'>
                            <Skeleton className='h-28' />
                        </LoadingRegion>
                    )}
                </Section>
            )

        const playedCount = stats.lamps.reduce((sum, { count }) => sum + count, 0)
        const lamps = PLAYED_LAMPS.map((displayed) => ({
            ...displayed,
            count:
                stats.lamps.find(({ clear, assist_grade }) => isSameDisplayLamp(displayed, { lamp: clear, assistGrade: assist_grade }))?.count ?? 0,
        }))
        const titles = { 'lamp': t('stats.lampTitle'), 'play-days': t('playDays.title') } as const satisfies Record<StatsMode, string>

        return (
            <>
                <FactTiles
                    size='value'
                    className='grid-cols-2 border-b md:grid-cols-3'
                    items={[
                        { id: 'plays', label: t('stats.totalPlays'), value: formatCount(stats.total_plays), hint: t('stats.totalPlaysHint') },
                        {
                            id: 'cleared',
                            label: t('stats.clearedCharts'),
                            value: formatCount(stats.cleared),
                            hint:
                                stats.scratch_auto_charts > 0
                                    ? t('stats.clearedHintWithScratchAuto', { played: playedCount, scratchAuto: stats.scratch_auto_charts })
                                    : t('stats.clearedHint', { played: playedCount }),
                        },
                        {
                            id: 'rate',
                            label: t('stats.clearRate'),
                            value: formatPercent(stats.cleared, playedCount),
                            hint: t('stats.clearRateHint'),
                            className: 'max-md:col-span-2',
                        },
                    ]}
                />
                <Section
                    title={titles[mode]}
                    end={
                        <SegmentedControl
                            variant='flush'
                            aria-label={t('playDays.modeLabel')}
                            options={[
                                { value: 'lamp', label: titles.lamp },
                                { value: 'play-days', label: titles['play-days'] },
                            ]}
                            value={mode}
                            onChange={setMode}
                        />
                    }>
                    {mode === 'lamp' ? (
                        <div className='p-3.5'>
                            <LampDistribution
                                lamps={lamps}
                                played={stats.cleared}
                                total={playedCount}
                                playedLabel={t('stats.clearedLabel')}
                                rateLabel={t('stats.clearRate')}
                            />
                        </div>
                    ) : (
                        <PlayerPlayDays playerId={playerId} nextFocusRef={contentRef} />
                    )}
                </Section>
            </>
        )
    }

    return (
        <div ref={contentRef} tabIndex={-1} className='flex min-w-0 flex-col border-b border-border outline-none'>
            {renderContent()}
        </div>
    )
}
