import { listProperties } from '@entities/memo/database/database-parts'
import {
    type CalculationFunction,
    chartSchema,
    type MemoChart,
    type MemoGroupKey,
    type MemoProperty,
    type MemoSource,
    type MemoView,
} from '@entities/memo/database/database.schema'
import { calculateRows, getNumberType, listCalculations } from '@entities/memo/database/row-calculation'
import { groupRows, type RowGroup } from '@entities/memo/database/row-group'
import { listPeriods } from '@entities/memo/database/row-period'
import { hasOptions } from '@entities/memo/database/row-value'
import { findSubgrouping, type ViewGrouping } from '@entities/memo/database/view-rows'
import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** What the height of a bar stands for. */
export type ChartMeasure = { property: MemoProperty; function: CalculationFunction; type: 'number' | 'days' | 'share' | 'count' }

/** `isRest` is for everything that has no color of its own any more. */
export type ChartSeries = { id: string; key: MemoGroupKey; isRest: boolean; tone: number }

export type ChartPart = { rows: readonly MemoPage[]; value: number | null }

/** One place on a chart. `parts` are in the order of the series. */
export type ChartGroup = ChartPart & { id: string; key: MemoGroupKey; isRest: boolean; parts: readonly ChartPart[] }

export type ChartData = {
    measure: ChartMeasure
    /** What all rows come to. */
    total: number | null
    groups: readonly ChartGroup[]
    series: readonly ChartSeries[]
    /** How the groups are put into groups once more. `null` means that there is only one series. */
    subgrouping: ViewGrouping | null
}

/** So many colors can be told apart. */
export const TONE_COUNT = 5
const MAX_PERIODS = 400
const PERIOD_OF_WAY = { value: 'day', week: 'week', month: 'month', year: 'year' } as const
const REST_ID = 'rest'

export const getChart = ({ config }: Pick<MemoView, 'config'>): MemoChart => config.chart ?? chartSchema.parse({})

/** The calculations that come to a number. */
export const listMeasures = (property: MemoProperty) => listCalculations(property).filter((name) => getNumberType(name) !== null)

/** What a chart counts. It is the number of rows, unless the view names something that is there. */
export const findMeasure = (source: MemoSource, view: MemoView): ChartMeasure | null => {
    const properties = listProperties(source)
    const { value } = getChart(view)
    const said = properties.find(({ id }) => id === value?.propertyId)
    if (said !== undefined && value !== null && value !== undefined) {
        const type = getNumberType(value.function)
        if (type !== null && listMeasures(said).includes(value.function)) return { property: said, function: value.function, type }
    }
    const title = properties.find(({ type }) => type === 'title')
    return title === undefined ? null : { property: title, function: 'count', type: 'count' }
}

/** A sum of nothing is zero, but an average of nothing is not there. */
const measure = (rows: readonly MemoPage[], { property, function: name }: ChartMeasure): number | null => {
    const calculated = calculateRows(rows, property, name)
    if (calculated === null) return name === 'sum' ? 0 : null
    return typeof calculated.value === 'number' ? calculated.value : null
}

/** Whether every option can be told from the others by its own color. */
export const haveOwnColors = ({ property, grouping }: ViewGrouping) => {
    const colors = property.options.flatMap(({ color }) => color ?? [])
    return (
        hasOptions(property) && grouping.by !== 'status_group' && colors.length === property.options.length && new Set(colors).size === colors.length
    )
}

type ToneGroup = RowGroup & { isRest: boolean }

const mergeRows = (groups: readonly RowGroup[]) => [...new Set(groups.flatMap(({ rows }) => rows))]

/** Keeps the largest groups and puts the others together, so that no color stands for two of them. */
const foldGroups = (groups: readonly RowGroup[], grouping: ViewGrouping): readonly ToneGroup[] => {
    if (haveOwnColors(grouping) || groups.length <= TONE_COUNT) return groups.map((group) => ({ ...group, isRest: false }))
    const kept = groups.toSorted((left, right) => right.rows.length - left.rows.length).slice(0, TONE_COUNT)
    const rest = groups.filter((group) => !kept.includes(group))
    return [
        ...groups.filter((group) => kept.includes(group)).map((group) => ({ ...group, isRest: false })),
        { key: null, rows: mergeRows(rest), isRest: true },
    ]
}

/** Puts in the days, weeks, months or years that no row has, because a chart without them says that they never were. */
const fillPeriods = (groups: readonly RowGroup[], { grouping, property }: ViewGrouping): readonly RowGroup[] => {
    const { by, direction, hidesEmpty } = grouping
    const isDate = property.type === 'date' || property.type === 'created_time' || property.type === 'edited_time'
    if (!isDate || hidesEmpty || by === 'letter' || by === 'status_group') return groups
    const days = groups.flatMap(({ key }) => (typeof key === 'string' ? [key] : [])).toSorted()
    const [first, last] = [days[0], days.at(-1)]
    const periods = first === undefined || last === undefined ? null : listPeriods(first, last, PERIOD_OF_WAY[by], MAX_PERIODS)
    if (periods === null) return groups
    const known = new Map(groups.map((group) => [group.key, group]))
    const hidden = grouping.hidden ?? []
    const filled = periods.filter((key) => !hidden.includes(key)).map((key) => known.get(key) ?? { key, rows: [] })
    return [...(direction === 'desc' ? filled.toReversed() : filled), ...groups.filter(({ key }) => typeof key !== 'string')]
}

const createId = ({ key, isRest }: Pick<ToneGroup, 'key' | 'isRest'>) => (isRest ? REST_ID : JSON.stringify(key))

const addUp = (groups: readonly ChartGroup[]): readonly ChartGroup[] => {
    const addTo = (index: number, read: (group: ChartGroup) => number | null | undefined) =>
        groups.slice(0, index + 1).reduce((sum, group) => sum + (read(group) ?? 0), 0)
    return groups.map((group, index) => ({
        ...group,
        value: addTo(index, ({ value }) => value),
        parts: group.parts.map((part, place) => ({ ...part, value: addTo(index, ({ parts }) => parts[place]?.value) })),
    }))
}

/** What a chart draws. The app has all rows, so it counts them by itself, and the chart is there without a connection. */
export const createChartData = (
    source: MemoSource,
    view: MemoView,
    { rows, groups }: { rows: readonly MemoPage[]; groups: readonly RowGroup[] | null },
    grouping: ViewGrouping | null,
    calendar: MemoCalendar,
): ChartData | null => {
    const chart = getChart(view)
    const wanted = findMeasure(source, view)
    if (wanted === null) return null

    const isDonut = chart.type === 'donut'
    const subgrouping = isDonut || chart.type === 'number' ? null : findSubgrouping(source, view)
    const total = measure(rows, wanted)
    if (chart.type === 'number' || grouping === null || groups === null) return { measure: wanted, total, groups: [], series: [], subgrouping: null }

    const split = (own: readonly MemoPage[], by: ViewGrouping) => {
        const hidden = by.grouping.hidden ?? []
        return groupRows(own, by.grouping, by.property, calendar).filter(({ key }) => !hidden.includes(key))
    }
    const tones =
        subgrouping === null
            ? []
            : foldGroups(
                  split(rows, subgrouping).filter((group) => group.rows.length > 0),
                  subgrouping,
              )
    const kept = new Set(tones.filter(({ isRest }) => !isRest).map(({ key }) => key))

    const createParts = (own: readonly MemoPage[]): readonly ChartPart[] => {
        if (subgrouping === null) return [{ rows: own, value: measure(own, wanted) }]
        const inside = split(own, subgrouping)
        return tones.map(({ key, isRest }) => {
            const members = isRest
                ? mergeRows(inside.filter((group) => !kept.has(group.key)))
                : (inside.find((group) => group.key === key)?.rows ?? [])
            return { rows: members, value: measure(members, wanted) }
        })
    }

    const shown = isDonut ? foldGroups(groups, grouping) : fillPeriods(groups, grouping).map((group) => ({ ...group, isRest: false }))
    const placed = shown
        .map(({ key, rows: own, isRest }): ChartGroup => ({
            id: createId({ key, isRest }),
            key,
            isRest,
            rows: own,
            value: measure(own, wanted),
            parts: createParts(own),
        }))
        .filter(({ value }) => !(chart.hidesZero || isDonut) || (value !== null && value !== 0))
    const sign = chart.sort === 'descending' ? -1 : 1
    const sorted = chart.sort === 'group' ? placed : placed.toSorted((left, right) => ((left.value ?? 0) - (right.value ?? 0)) * sign)

    return {
        measure: wanted,
        total,
        groups: chart.isCumulative && !isDonut ? addUp(sorted) : sorted,
        series: tones.map(({ key, isRest }, tone) => ({ id: createId({ key, isRest }), key, isRest, tone })),
        subgrouping,
    }
}

/** Where a part of a bar begins and ends. */
export type ChartSpan = { from: number; to: number }

/** How the parts of a bar stand on each other. What is less than nothing hangs below the line. */
export const stackParts = ({ parts }: ChartGroup, stack: MemoChart['stack']): readonly ChartSpan[] => {
    if (stack === 'side_by_side') return parts.map(({ value }) => ({ from: 0, to: value ?? 0 }))
    const whole = parts.reduce((sum, { value }) => sum + Math.abs(value ?? 0), 0)
    const values = parts.map(({ value }) => (stack === 'percent' && whole > 0 ? (value ?? 0) / whole : (value ?? 0)))
    return values.map((value, index) => {
        const from = values.slice(0, index).reduce((sum, other) => (other < 0 === value < 0 ? sum + other : sum), 0)
        return { from, to: from + value }
    })
}
