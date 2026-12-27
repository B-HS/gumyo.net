'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { type FC, useRef } from 'react'
import { metricsSeriesQueryOptions } from '@entities/gumyo/metrics-log/metrics-log.query'
import { TrendChart } from '@features/gumyo/trend-chart/trend-chart'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { Section } from '@shared/ui/section'

export type MetricsTrendProps = { deviceId: string; field: string; from?: string; to?: string }

export const MetricsTrend: FC<MetricsTrendProps> = (query) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const { data: points, isError, refetch } = useQuery({ ...metricsSeriesQueryOptions(query), placeholderData: keepPreviousData })

    const renderTrend = () => {
        if (points)
            return points.length > 0 ? (
                <TrendChart name={query.field} points={points} />
            ) : (
                <EmptyState size='section' title='이 기간에는 값이 없습니다' />
            )
        if (!isError) return <ListSkeleton label='추이를 불러오는 중' />

        return <LoadError title='추이를 불러오지 못했습니다' retryLabel='다시 시도' nextFocusRef={contentRef} onRetry={() => refetch()} />
    }

    return (
        <Section title='추이' description={query.field} isDescriptionKept className='shrink-0 last:border-b'>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 flex-col outline-none'>
                {renderTrend()}
            </div>
        </Section>
    )
}
