'use client'

import type { FC } from 'react'
import { Card } from '@sharpening/core/components/card'
import { cn } from '@sharpening/core/lib/cn'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import type { Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import { ChartCard, type ChartCardProps } from '@features/iidx-rank/chart-card-grid/chart-card'
import { getChartEmptyCells } from '@features/iidx-rank/chart-card-grid/get-chart-empty-cells'
import { CHART_CARD_GRID_CLASS_NAME } from '@shared/iidx-rank/constants/checker'
import { CHART_CARD_BODY_CLASS_NAMES } from '@shared/iidx-rank/constants/display'

export type ChartCardGridProps = Omit<ChartCardProps, 'chart' | 'record' | 'isSaving'> & {
    charts: Chart[]
    records: ReadonlyMap<string, ChartRecord>
    label: string
    pendingChartId: string | null
}

export const ChartCardGrid: FC<ChartCardGridProps> = ({ charts, records, label, pendingChartId, ...cardProps }) => (
    <ul aria-label={label} aria-busy={cardProps.isRecordsPending} className={CHART_CARD_GRID_CLASS_NAME}>
        {charts.map((chart) => (
            <li key={chart.id} className='min-w-0'>
                <ChartCard {...cardProps} chart={chart} record={records.get(chart.id)} isSaving={pendingChartId === chart.id} />
            </li>
        ))}
        {getChartEmptyCells(charts.length).map(({ id, className }) => (
            <li key={id} aria-hidden='true' className={cn('min-w-0', className)}>
                <Card className={cn('border-0', CHART_CARD_BODY_CLASS_NAMES[cardProps.versionDisplay])} />
            </li>
        ))}
    </ul>
)
