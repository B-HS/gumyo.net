'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { playerRatingQueryOptions } from '@entities/rbms/player/player.query-options'
import type { RatingCandidate } from '@entities/rbms/player/player.schema'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { RatingChartRow } from '@features/rbms/rating/rating-chart-row'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { CLEAR_LAMP_LABEL } from '@shared/rbms/constants/clear-lamp'
import { formatRating } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { FactTiles } from '@shared/ui/fact-tiles'
import { LoadingRegion } from '@shared/ui/loading-region'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type PlayerRatingProps = { playerId: string }

const RATING_VIEWS = ['counted', 'candidates'] as const

type RatingView = (typeof RATING_VIEWS)[number]

const formatSigned = (points: number) => (points > 0 ? `+${formatRating(points)}` : formatRating(points))

export const PlayerRating: FC<PlayerRatingProps> = ({ playerId }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const [view, setView] = useState<RatingView>('counted')
    const t = useTranslations('browse.player.rating')
    const { data: rating, isError, isFetching, refetch } = useQuery(playerRatingQueryOptions(playerId))

    const renderContent = () => {
        if (!rating)
            return (
                <Section title={t('title')}>
                    {isError ? (
                        <RbmsLoadError title={t('loadError')} isRetrying={isFetching} nextFocusRef={contentRef} onRetry={refetch} />
                    ) : (
                        <LoadingRegion label={t('loading')} className='p-3.5'>
                            <Skeleton className='h-28' />
                        </LoadingRegion>
                    )}
                </Section>
            )

        if (rating.counted_charts === 0)
            return (
                <Section title={t('title')}>
                    <EmptyState size='section' title={t('empty')} />
                </Section>
            )

        const getStepLabel = ({ step }: RatingCandidate) => {
            if (step.kind === 'rank') return t('stepRank', { rank: step.rank })
            return step.lamp === 'FullCombo' ? t('stepFullCombo') : t('stepLamp', { lamp: CLEAR_LAMP_LABEL[step.lamp] })
        }

        const renderCandidates = () =>
            rating.candidates.length === 0 ? (
                <EmptyState size='section' title={t('candidatesEmpty')} />
            ) : (
                <RowList label={t('candidatesLabel')} hasClosingLine={false}>
                    {rating.candidates.map((candidate) => (
                        <RatingChartRow
                            key={candidate.md5}
                            md5={candidate.md5}
                            level={candidate.level}
                            title={candidate.title}
                            artist={candidate.artist}
                            best={candidate.best}
                            emptyLabel={t('unplayed')}
                            points={formatSigned(candidate.gain)}
                            detail={getStepLabel(candidate)}
                        />
                    ))}
                </RowList>
            )

        return (
            <>
                <FactTiles
                    size='value'
                    label={t('title')}
                    className='grid-cols-2 border-b md:grid-cols-3'
                    items={[
                        {
                            id: 'total',
                            label: t('title'),
                            value: formatRating(rating.total),
                            hint:
                                rating.counted_charts < rating.chart_limit
                                    ? t('totalHintPartial', { limit: rating.chart_limit, counted: rating.counted_charts })
                                    : t('totalHint', { limit: rating.chart_limit }),
                        },
                        { id: 'average', label: t('average'), value: `★${formatRating(rating.average)}`, hint: t('averageHint') },
                        {
                            id: 'normal-total',
                            label: t('normalTotal'),
                            value: formatRating(rating.normal_total),
                            hint: t('normalTotalHint'),
                            className: 'max-md:col-span-2',
                        },
                    ]}
                />
                <Section
                    title={t(`${view}Tab`)}
                    end={
                        <SegmentedControl
                            variant='flush'
                            aria-label={t('viewLabel')}
                            options={RATING_VIEWS.map((value) => ({ value, label: t(`${value}Tab`) }))}
                            value={view}
                            onChange={setView}
                        />
                    }
                    foot={<SectionFootnote>{t('note')}</SectionFootnote>}>
                    {view === 'counted' ? (
                        <RowList label={t('countedLabel')} hasClosingLine={false}>
                            {rating.entries.map(({ md5, level, title, artist, best, points }) => (
                                <RatingChartRow
                                    key={md5}
                                    md5={md5}
                                    level={level}
                                    title={title}
                                    artist={artist}
                                    best={best}
                                    emptyLabel={t('unplayed')}
                                    points={formatRating(points.total)}
                                    detail={t('breakdown', {
                                        level: points.level,
                                        score: formatSigned(points.score),
                                        lamp: formatSigned(points.lamp),
                                    })}
                                />
                            ))}
                        </RowList>
                    ) : (
                        renderCandidates()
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
