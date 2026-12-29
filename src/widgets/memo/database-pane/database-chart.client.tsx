'use client'

import { ChartColumn } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { createChartData, getChart } from '@entities/memo/database/chart'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { ViewGrouping, ViewRows } from '@entities/memo/database/view-rows'
import { BarChart } from '@features/memo/chart/bar-chart'
import { ChartLegend } from '@features/memo/chart/chart-legend'
import { ChartTable } from '@features/memo/chart/chart-table'
import { ColumnChart } from '@features/memo/chart/column-chart'
import { DonutChart } from '@features/memo/chart/donut-chart'
import { LineChart } from '@features/memo/chart/line-chart'
import { useChartDrawing } from '@features/memo/chart/use-chart-drawing'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ChartRowsDialog } from '@widgets/memo/database-pane/chart-rows-dialog.client'

type DatabaseChartProps = {
    source: MemoSource
    view: MemoView
    shown: ViewRows
    grouping: ViewGrouping | null
    getRowHref: (rowId: string) => string
}

/** The rows of a view as a picture. The same numbers are there as a table, and each part opens the rows behind it. */
export const DatabaseChart: FC<DatabaseChartProps> = ({ source, view, shown, grouping, getRowHref }) => {
    const [isTable, setIsTable] = useState(false)
    const [openedId, setOpenedId] = useState<string | null>(null)

    const t = useTranslations('memo.chart')
    const calendar = useMemoCalendar()
    const { nameValue, writeShare, writeValue, createDrawing } = useChartDrawing()

    const chart = getChart(view)
    const data = createChartData(source, view, shown, grouping, calendar)
    const caption = chart.caption === '' ? null : <p className='text-2xs leading-normal text-pretty text-muted-foreground'>{chart.caption}</p>

    if (data !== null && chart.type === 'number')
        return (
            <div className='flex flex-col gap-2 p-4 md:p-5'>
                <p className='text-xs leading-normal text-muted-foreground'>{chart.valueLabel || nameValue(data)}</p>
                <p className='text-4xl leading-none font-semibold tracking-tight'>{writeValue(data.total, data)}</p>
                {caption}
            </div>
        )
    if (data === null || grouping === null)
        return <EmptyState title={t('noGroupTitle')} description={t('noGroupDescription')} icon={<ChartColumn />} />
    if (data.groups.length === 0) return <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} icon={<ChartColumn />} />

    const title = t('title', { value: nameValue(data), group: grouping.property.name })
    const drawing = createDrawing(title, chart, data, grouping)
    const opened = drawing.groups.find(({ group }) => group.id === openedId)
    const parts = { drawing, onGroupOpen: setOpenedId }

    const renderChart = () => {
        if (isTable) return <ChartTable {...parts} groupName={grouping.property.name} valueName={nameValue(data)} />
        switch (chart.type) {
            case 'bar':
                return <BarChart {...parts} />
            case 'line':
                return <LineChart {...parts} />
            case 'donut':
                return <DonutChart {...parts} total={writeValue(data.total, data)} writeShare={(share) => writeShare(share, data)} />
            default:
                return <ColumnChart {...parts} />
        }
    }

    return (
        <>
            <div className='sticky start-0 flex h-9 w-full shrink-0 items-stretch border-b border-border bg-card'>
                <p className='flex min-w-0 flex-1 items-center px-3.5'>
                    <span className='truncate text-xs leading-normal font-semibold'>{title}</span>
                </p>
                <BarButton label={t(isTable ? 'asChart' : 'asTable')} onClick={() => setIsTable(!isTable)} />
            </div>
            <div className='flex min-w-0 flex-col gap-4 p-4 md:p-5'>
                {chart.hasLegend && !isTable && drawing.series.length > 1 ? (
                    <ChartLegend label={t('legend')} series={drawing.series} isLine={chart.type === 'line'} />
                ) : null}
                {renderChart()}
                {caption}
            </div>
            {opened === undefined ? null : (
                <ChartRowsDialog
                    key={opened.group.id}
                    name={opened.name}
                    text={opened.text}
                    rows={opened.group.rows}
                    getRowHref={getRowHref}
                    onClose={() => setOpenedId(null)}
                />
            )}
        </>
    )
}
