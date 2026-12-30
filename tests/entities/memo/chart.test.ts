import { describe, expect, test } from 'bun:test'
import { type ChartData, createChartData, findMeasure, listMeasures, stackParts } from '@entities/memo/database/chart'
import { createChartScale, createLinePath, placeOnScale } from '@entities/memo/database/chart-scale'
import { chartSchema, type MemoChart, type MemoViewConfig } from '@entities/memo/database/database.schema'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import { findGrouping, listViewRows } from '@entities/memo/database/view-rows'
import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const KINDS = ['food', 'home', 'ride', 'book', 'cat', 'tax', 'gift'].map((id, index) => createMemoOption({ id, name: id, position: `a${index}` }))
const SOURCE = createMemoSource({
    id: 'rows',
    databaseId: 'money',
    properties: [
        createMemoProperty('title', { id: 'name' }),
        createMemoProperty('select', { id: 'kind', options: KINDS }),
        createMemoProperty('checkbox', { id: 'paid' }),
        createMemoProperty('date', { id: 'day' }),
        createMemoProperty('number', { id: 'cost' }),
    ],
})
const CALENDAR = { today: '2026-12-29', weekStartsOn: 'monday' } as const satisfies MemoCalendar

const createRow = (id: string, kind: string | null, day: string | null, cost: number | null, isPaid = false) => {
    const values: MemoValueChanges = {
        kind: kind === null ? null : { select: kind },
        day: day === null ? null : { date: { from: day, to: null, timeZone: null } },
        cost: cost === null ? null : { number: cost },
        paid: isPaid ? { checkbox: true } : null,
    }
    return createMemoPage({ id, values: Object.fromEntries(Object.entries(values).flatMap(([key, value]) => (value ? [[key, value]] : []))) })
}
const ROWS = [
    createRow('a', 'food', '2026-09-03', 30, true),
    createRow('b', 'food', '2026-09-20', 10),
    createRow('c', 'home', '2026-12-01', 50, true),
    createRow('d', 'ride', '2026-12-08', null),
    createRow('e', null, null, 5),
]
const SUM = { propertyId: 'cost', function: 'sum' } as const
const MONTHS = { propertyId: 'day', by: 'month', direction: 'asc' } as const
const BY_KIND = { propertyId: 'kind', by: 'value', direction: 'asc', hidesEmpty: true } as const

const draw = (chart: Partial<MemoChart>, config: MemoViewConfig = {}, rows = ROWS): ChartData => {
    const view = createMemoView({
        id: 'chart',
        pageId: 'money',
        sourceId: 'rows',
        type: 'chart',
        config: { ...config, chart: { ...chartSchema.parse({}), ...chart } },
    })
    const shown = listViewRows(rows, SOURCE, view, { calendar: CALENDAR, me: null })
    const data = createChartData(SOURCE, view, shown, findGrouping(SOURCE, view), CALENDAR)
    if (data === null) throw new Error('Nothing to draw')
    return data
}
const read = ({ groups }: ChartData) => groups.map(({ key, isRest, value }) => [isRest ? 'rest' : key, value])

describe('what a chart counts', () => {
    test('is the number of rows until somebody says something else', () => {
        expect(read(draw({}, { group: BY_KIND }))).toEqual([
            ['food', 2],
            ['home', 1],
            ['ride', 1],
            [null, 1],
        ])
        expect(read(draw({ value: SUM }, { group: BY_KIND }))).toEqual([
            ['food', 40],
            ['home', 50],
            ['ride', 0],
            [null, 5],
        ])
    })

    test('finds something to group by, as a board does', () => {
        expect(draw({}).groups.map(({ key }) => key)).toEqual([...KINDS.map(({ id }) => id), null])
        expect(draw({ type: 'number', value: SUM })).toMatchObject({ total: 95, groups: [] })
    })

    test('goes back to the number of rows when the property is gone or cannot be counted that way', () => {
        const measureOf = (value: MemoChart['value']) =>
            findMeasure(
                SOURCE,
                createMemoView({ id: 'v', pageId: 'money', sourceId: 'rows', config: { chart: { ...chartSchema.parse({}), value } } }),
            )
        expect(measureOf({ propertyId: 'gone', function: 'sum' })).toMatchObject({ function: 'count', type: 'count' })
        expect(measureOf({ propertyId: 'kind', function: 'sum' })).toMatchObject({ function: 'count' })
        expect(measureOf({ propertyId: 'day', function: 'latest' })).toMatchObject({ function: 'count' })
        expect(measureOf({ propertyId: 'day', function: 'date_range' })).toMatchObject({ function: 'date_range', type: 'days' })
        expect(measureOf({ propertyId: 'paid', function: 'percent_checked' })).toMatchObject({ type: 'share' })
        expect(listMeasures(createMemoProperty('date', { id: 'day' }))).not.toContain('latest')
    })

    test('says that an average of nothing is not there, and that a sum of nothing is zero', () => {
        const average = draw({ value: { propertyId: 'cost', function: 'average' } }, { group: MONTHS })
        expect(average.groups.map(({ value }) => value)).toEqual([20, null, null, 50, 5])
        expect(draw({ value: SUM }, { group: MONTHS }).groups.map(({ value }) => value)).toEqual([40, 0, 0, 50, 5])
    })
})

describe('the groups of a chart', () => {
    test('have the months between two that have rows, unless empty ones are hidden', () => {
        const keys = (config: MemoViewConfig) => draw({}, config).groups.map(({ key }) => key)
        expect(keys({ group: MONTHS })).toEqual(['2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01', null])
        expect(keys({ group: { ...MONTHS, direction: 'desc' } })).toEqual(['2026-12-01', '2026-11-01', '2026-10-01', '2026-09-01', null])
        expect(keys({ group: { ...MONTHS, hidesEmpty: true } })).toEqual(['2026-09-01', '2026-12-01', null])
        expect(keys({ group: { ...MONTHS, hidden: ['2026-10-01', null] } })).toEqual(['2026-09-01', '2026-11-01', '2026-12-01'])
    })

    test('do not grow without end when one day is far away', () => {
        const rows = [createRow('old', 'food', '1970-01-01', 1), createRow('new', 'food', '2026-01-01', 1)]
        expect(draw({}, { group: { ...MONTHS, by: 'value' } }, rows).groups).toHaveLength(2)
    })

    test('can go by their size, add up and leave out zeros', () => {
        expect(read(draw({ value: SUM, sort: 'descending', hidesZero: true }, { group: BY_KIND }))).toEqual([
            ['home', 50],
            ['food', 40],
            [null, 5],
        ])
        expect(read(draw({ value: SUM, sort: 'ascending' }, { group: BY_KIND })).map(([, value]) => value)).toEqual([0, 5, 40, 50])
        const { groups } = draw({ value: SUM, isCumulative: true }, { group: MONTHS, subgroup: BY_KIND })
        expect(groups.map(({ value }) => value)).toEqual([40, 40, 40, 90, 95])
        expect(groups.at(-1)?.parts.map(({ value }) => value)).toEqual([40, 50, 0, 5])
    })
})

describe('the colors of a chart', () => {
    test('are the groups inside of the groups', () => {
        const { series, groups } = draw({ value: SUM }, { group: { propertyId: 'paid', by: 'value', direction: 'asc' }, subgroup: BY_KIND })
        expect(series.map(({ key }) => key)).toEqual(['food', 'home', 'ride', null])
        expect(groups.map(({ parts }) => parts.map(({ value }) => value))).toEqual([
            [10, 0, 0, 5],
            [30, 50, 0, 0],
        ])
    })

    test('stay apart: what is too much for them comes together, unless the options have colors of their own', () => {
        const rows = KINDS.flatMap(({ id }, index) =>
            Array.from({ length: index + 1 }, (_, place) => createRow(`${id}-${place}`, id, '2026-09-01', 1)),
        )
        const { series, groups } = draw({}, { group: MONTHS, subgroup: BY_KIND }, rows)
        expect(series.map(({ key, isRest }) => (isRest ? 'rest' : key))).toEqual(['ride', 'book', 'cat', 'tax', 'gift', 'rest'])
        expect(groups[0]?.parts.map(({ value }) => value)).toEqual([3, 4, 5, 6, 7, 3])
        expect(read(draw({ type: 'donut' }, { group: BY_KIND }, rows)).at(-1)).toEqual(['rest', 3])
    })
})

describe('where a chart puts things', () => {
    test('stacks the parts, with what is less than nothing below the line', () => {
        const parts = [3, -2, 5, null].map((value) => ({ rows: [], value }))
        const group = { id: 'x', key: 'x', isRest: false, rows: [], value: 6, parts }
        expect(stackParts(group, 'normal')).toEqual([
            { from: 0, to: 3 },
            { from: 0, to: -2 },
            { from: 3, to: 8 },
            { from: 8, to: 8 },
        ])
        expect(stackParts(group, 'percent')[2]).toEqual({ from: 0.3, to: 0.8 })
        expect(stackParts(group, 'side_by_side').map(({ from }) => from)).toEqual([0, 0, 0, 0])
    })

    test('has an axis in round numbers with zero on it', () => {
        expect(createChartScale([616_200, 455_100])).toEqual({ min: 0, max: 800_000, ticks: [0, 200_000, 400_000, 600_000, 800_000] })
        expect(createChartScale([-3, 12])).toEqual({ min: -5, max: 15, ticks: [-5, 0, 5, 10, 15] })
        expect(createChartScale([0.1, 0.3])).toEqual({ min: 0, max: 0.3, ticks: [0, 0.1, 0.2, 0.3] })
        expect(createChartScale([1, 2], { smallestStep: 1 }).ticks).toEqual([0, 1, 2])
        expect(createChartScale([]).max).toBe(1)
        expect(createChartScale([50], { min: 20, max: 70 })).toEqual({ min: 20, max: 70, ticks: [20, 40, 60] })
    })

    test('keeps everything inside of the axis', () => {
        const scale = createChartScale([50], { min: 20, max: 70 })
        expect([10, 20, 45, 70, 99].map((value) => placeOnScale(value, scale))).toEqual([0, 0, 0.5, 1, 1])
    })

    test('draws a smooth line that shows no peak that is not there', () => {
        const points = [
            { x: 0, y: 10 },
            { x: 30, y: 40 },
            { x: 60, y: 40 },
        ]
        expect(createLinePath(points, false)).toBe('M0 10L30 40L60 40')
        expect(createLinePath(points, true)).toBe('M0 10C10 20 20 40 30 40C40 40 50 40 60 40')
        expect(createLinePath([], true)).toBe('')
    })
})
