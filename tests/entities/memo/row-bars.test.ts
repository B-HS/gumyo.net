import { describe, expect, test } from 'bun:test'
import {
    changeBar,
    createBarValues,
    findDateSource,
    getTimelineScale,
    listMonthWeeks,
    listPeriodStarts,
    placeBars,
    readRowBar,
} from '@entities/memo/database/row-bars'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const DAY = createMemoProperty('date', { id: 'day' })
const DUE = createMemoProperty('date', { id: 'due' })
const MADE = createMemoProperty('created_time', { id: 'made' })
const SOURCE = createMemoSource({ id: 'tasks', databaseId: 'db', properties: [MADE, DAY, DUE] })
const VIEW = createMemoView({ id: 'view', pageId: 'db', sourceId: 'tasks', type: 'calendar' })
const ONE = { start: DAY, end: null }
const TWO = { start: DAY, end: DUE }

const createDate = (from: string, to: string | null = null) => ({ date: { from, to, timeZone: null } })
const createBar = (id: string, from: string, to = from) => ({ page: createMemoPage({ id }), from, to })

describe('the days of a row', () => {
    test('a view goes by the date that it names, or by the first one that the user writes', () => {
        expect(findDateSource(SOURCE, VIEW)).toEqual({ start: DAY, end: null })
        expect(findDateSource(SOURCE, { ...VIEW, config: { datePropertyId: 'made', endPropertyId: 'due' } })).toEqual({ start: MADE, end: DUE })
        expect(findDateSource({ ...SOURCE, properties: [] }, VIEW)).toBeNull()
    })

    test('the last day comes from the date itself or from another one, and never before the first', () => {
        const page = createMemoPage({ id: 'row', values: { day: createDate('2027-01-04', '2027-01-06'), due: createDate('2027-01-02') } })

        expect(readRowBar(page, ONE)).toMatchObject({ from: '2027-01-04', to: '2027-01-06' })
        expect(readRowBar(page, TWO)).toMatchObject({ from: '2027-01-04', to: '2027-01-04' })
        expect(readRowBar(createMemoPage({ id: 'empty' }), ONE)).toBeNull()
    })
})

describe('moving a bar', () => {
    test('an end stops at the other one', () => {
        const bar = { from: '2027-01-04', to: '2027-01-06' }

        expect(changeBar(bar, { kind: 'move', days: 3 })).toEqual({ from: '2027-01-07', to: '2027-01-09' })
        expect(changeBar(bar, { kind: 'start', days: 9 })).toEqual({ from: '2027-01-06', to: '2027-01-06' })
        expect(changeBar(bar, { kind: 'end', days: -9 })).toEqual({ from: '2027-01-04', to: '2027-01-04' })
    })

    test('a day stays one day, and gets an end only when its end is moved', () => {
        const page = createMemoPage({ id: 'row', values: { day: createDate('2027-01-04') } })

        expect(createBarValues(page, ONE, { kind: 'move', days: 1 })).toEqual({ day: createDate('2027-01-05') })
        expect(createBarValues(page, ONE, { kind: 'end', days: 2 })).toEqual({ day: createDate('2027-01-04', '2027-01-06') })
        expect(createBarValues(createMemoPage({ id: 'empty' }), ONE, { kind: 'move', days: 1 })).toEqual({})
    })

    test('a period that becomes one day loses its end, and keeps it when all of it moves', () => {
        const page = createMemoPage({ id: 'row', values: { day: createDate('2027-01-04', '2027-01-05') } })

        expect(createBarValues(page, ONE, { kind: 'end', days: -1 })).toEqual({ day: createDate('2027-01-04') })
        expect(createBarValues(page, ONE, { kind: 'move', days: 1 })).toEqual({ day: createDate('2027-01-05', '2027-01-06') })
    })

    test('the time of the day stays the same', () => {
        const nine = (day: number) => new Date(2027, 0, day, 9).toISOString()
        const page = createMemoPage({ id: 'row', values: { day: createDate(nine(4)) } })

        expect(createBarValues(page, ONE, { kind: 'move', days: 2 })).toEqual({ day: createDate(nine(6)) })
    })

    test('with two properties each end is written where it is', () => {
        const page = createMemoPage({ id: 'row', values: { day: createDate('2027-01-04'), due: createDate('2027-01-06') } })

        expect(createBarValues(page, TWO, { kind: 'end', days: 1 })).toEqual({ due: createDate('2027-01-07') })
        expect(createBarValues(page, TWO, { kind: 'move', days: 1 })).toEqual({ day: createDate('2027-01-05'), due: createDate('2027-01-07') })
    })
})

describe('where bars stand', () => {
    test('bars on the same day are in different lanes, and what goes on past the edge says so', () => {
        const placed = placeBars(
            [
                createBar('short', '2027-01-04'),
                createBar('long', '2027-01-01', '2027-01-05'),
                createBar('later', '2027-01-06'),
                createBar('gone', '2027-02-01'),
            ],
            '2027-01-03',
            7,
        )

        expect(placed.map(({ page, start, span, lane, isStart, isEnd }) => [page.id, start, span, lane, isStart, isEnd])).toEqual([
            ['long', 0, 3, 0, false, true],
            ['short', 1, 1, 1, true, true],
            ['later', 3, 1, 0, true, true],
        ])
    })

    test('a month has all the weeks that it touches', () => {
        expect(listMonthWeeks('2027-02-14', 'monday')).toEqual(['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'])
        expect(listMonthWeeks('2027-02-14', 'sunday')).toHaveLength(5)
    })

    test('the lines of a timeline stand at the beginnings of periods', () => {
        expect(listPeriodStarts('2026-12-15', 60, 'month', 'monday')).toEqual(['2026-12-01', '2027-01-01', '2027-02-01'])
        expect(listPeriodStarts('2027-01-01', 14, 'week', 'monday')).toEqual(['2026-12-28', '2027-01-04', '2027-01-11'])
        expect(listPeriodStarts('2026-07-01', 365, 'year', 'monday')).toEqual(['2026-01-01', '2027-01-01'])
        expect([getTimelineScale('hours'), getTimelineScale('two_weeks'), getTimelineScale(undefined)]).toEqual(['day', 'week', 'week'])
    })
})
