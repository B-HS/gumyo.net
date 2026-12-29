'use client'

import { useTranslations } from 'next-intl'
import { type ChartData, haveOwnColors, stackParts } from '@entities/memo/database/chart'
import { createChartScale } from '@entities/memo/database/chart-scale'
import type { MemoChart, MemoGroupKey } from '@entities/memo/database/database.schema'
import type { ViewGrouping } from '@entities/memo/database/view-rows'
import type { ChartDrawing } from '@features/memo/chart/chart-drawing.type'
import { CHART_TONE_CLASS, OPTION_TONE_CLASS, REST_TONE_CLASS } from '@features/memo/chart/chart-tone.constant'
import { useCalculatedText } from '@features/memo/database-view/use-calculated-text'
import { useGroupName } from '@features/memo/database-view/use-group-name'

const FIRST_TONE = CHART_TONE_CLASS[0]

/** Writes out the names, the numbers and the colors of a chart. */
export const useChartDrawing = () => {
    const t = useTranslations('memo.chart')
    const getGroupName = useGroupName()
    const { getFunctionName, writeCalculated } = useCalculatedText()

    const nameValue = ({ measure: { property, function: name } }: ChartData) =>
        name === 'count' ? t('rows') : t('valueOf', { name: property.name, calculation: getFunctionName(name) })

    const writeShare = (share: number, { measure }: ChartData) => writeCalculated({ type: 'share', value: share }, measure.property)

    const writeValue = (value: number | null, { measure }: ChartData) =>
        value === null ? t('nothing') : writeCalculated({ type: measure.type, value }, measure.property)

    const createDrawing = (label: string, chart: MemoChart, data: ChartData, grouping: ViewGrouping): ChartDrawing => {
        const { groups, series, subgrouping, measure } = data
        const isShare = chart.stack === 'percent' && series.length > 1 && (chart.type === 'column' || chart.type === 'bar')
        const stack = chart.type === 'line' ? 'side_by_side' : chart.stack
        const singleTone = chart.color ? OPTION_TONE_CLASS[chart.color] : FIRST_TONE

        /** Options keep their own color as long as it tells them apart. Without one, the colors are given out in the order. */
        const findTone = (view: ViewGrouping, { key, isRest }: { key: MemoGroupKey; isRest: boolean }, index: number) => {
            if (isRest) return REST_TONE_CLASS
            const color = haveOwnColors(view) ? view.property.options.find(({ id }) => id === key)?.color : null
            return color ? OPTION_TONE_CLASS[color] : (CHART_TONE_CLASS[index] ?? REST_TONE_CLASS)
        }

        const nameOf = (view: ViewGrouping, { key, isRest }: { key: MemoGroupKey; isRest: boolean }) => (isRest ? t('rest') : getGroupName(key, view))

        const drawnGroups = groups.map((group, index) => ({
            group,
            name: nameOf(grouping, group),
            text: writeValue(group.value, data),
            spans: stackParts(group, stack),
            texts: group.parts.map(({ value }) => writeValue(value, data)),
            toneClass: chart.type === 'donut' ? findTone(grouping, group, index) : singleTone,
        }))
        const lines = isShare ? [] : chart.lines
        const values = [...drawnGroups.flatMap(({ spans }) => spans.flatMap(({ from, to }) => [from, to])), ...lines.map(({ value }) => value)]
        const isCount = measure.type === 'count' || measure.type === 'days'

        return {
            label,
            chart,
            scale: isShare ? createChartScale([0, 1]) : createChartScale(values, { min: chart.min, max: chart.max, smallestStep: isCount ? 1 : 0 }),
            groups: drawnGroups,
            series:
                subgrouping === null
                    ? [{ id: 'all', name: nameValue(data), toneClass: singleTone }]
                    : series.map((one) => ({ id: one.id, name: nameOf(subgrouping, one), toneClass: findTone(subgrouping, one, one.tone) })),
            lines: lines.map(({ value, label: name, color }) => ({
                value,
                text: name === '' ? writeValue(value, data) : `${name} ${writeValue(value, data)}`,
                toneClass: color ? OPTION_TONE_CLASS[color] : REST_TONE_CLASS,
            })),
            writeTick: (value) => (isShare ? writeShare(value, data) : writeValue(value, data)),
        }
    }

    return { nameValue, writeShare, writeValue, createDrawing }
}
