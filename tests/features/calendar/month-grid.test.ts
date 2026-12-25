import { describe, expect, test } from 'bun:test'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { addMonths, computeWeekRows, getMonthGridDates, getMonthGridRange, getWeekSegment } from '@features/calendar/month-grid/month-grid'

const WEEK = ['2026-03-08', '2026-03-09', '2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13', '2026-03-14']

const makeEvent = (overrides: Partial<CalendarOccurrence> & Pick<CalendarOccurrence, 'id' | 'startDate' | 'endDate'>): CalendarOccurrence => ({
    title: '일정',
    groupId: null,
    isAllDay: true,
    occurrenceId: `${overrides.id}:${overrides.startDate}`,
    occurrenceDate: overrides.startDate,
    ...overrides,
})

const makeDayEvents = (date: string, count: number) =>
    Array.from({ length: count }, (_, index) => makeEvent({ id: `${date}-${index}`, startDate: date, endDate: date, title: String(index) }))

const computeWeek = (events: CalendarOccurrence[]) => computeWeekRows(WEEK, events)[0]

describe('getMonthGridDates', () => {
    test('일요일에 시작하는 42일을 준다', () => {
        const dates = getMonthGridDates('2026-02-15')
        expect(dates).toHaveLength(42)
        expect(dates[0]).toBe('2026-02-01')
        expect(dates.filter((date) => date.startsWith('2026-02'))).toHaveLength(28)
    })

    test('앞 달과 다음 달의 날짜로 채운다', () => {
        expect(getMonthGridRange('2026-04-01')).toEqual({ startDate: '2026-03-29', endDate: '2026-05-09' })
    })

    test('조회 범위가 다음 달로 넘어간 주까지 포함한다', () => {
        expect(getMonthGridRange('2026-02-15')).toEqual({ startDate: '2026-02-01', endDate: '2026-03-14' })
    })
})

describe('addMonths', () => {
    test.each([
        ['2026-03-15', 1, '2026-04-01'],
        ['2026-03-15', -1, '2026-02-01'],
        ['2026-12-15', 1, '2027-01-01'],
        ['2026-01-15', -1, '2025-12-01'],
        ['2026-01-31', 1, '2026-02-01'],
    ])('%s 에서 %i 달을 옮기면 %s 이다', (month, count, expected) => {
        expect(addMonths(month, count)).toBe(expected)
    })
})

describe('getWeekSegment', () => {
    test('주를 넘는 기간은 그 주에 걸친 칸만 준다', () => {
        expect(getWeekSegment(WEEK, { startDate: '2026-03-05', endDate: '2026-03-10' })).toEqual({
            startCol: 0,
            span: 3,
            isStart: false,
            isEnd: true,
        })
        expect(getWeekSegment(WEEK, { startDate: '2026-03-13', endDate: '2026-03-20' })).toEqual({
            startCol: 5,
            span: 2,
            isStart: true,
            isEnd: false,
        })
    })

    test('그 주에 없는 기간은 null 이다', () => {
        expect(getWeekSegment(WEEK, { startDate: '2026-03-01', endDate: '2026-03-07' })).toBeNull()
        expect(getWeekSegment(WEEK, { startDate: '2026-03-15', endDate: '2026-03-15' })).toBeNull()
    })
})

describe('computeWeekRows', () => {
    test('42일을 여섯 주로 나누고 일정이 없으면 최소 높이만 준다', () => {
        const rows = computeWeekRows(getMonthGridDates('2026-03-01'), [])
        expect(rows).toHaveLength(6)
        expect(rows.every(({ dates, layouts, minHeight }) => dates.length === 7 && layouts.length === 0 && minHeight === 120)).toBe(true)
        expect(rows[0].overflowByDay).toEqual([[], [], [], [], [], [], []])
    })

    test('겹치는 일정은 다른 줄에, 겹치지 않는 일정은 같은 줄에 놓는다', () => {
        const { layouts } = computeWeek([...makeDayEvents('2026-03-09', 2), ...makeDayEvents('2026-03-10', 1)])
        expect(layouts.map(({ startCol, lane }) => [startCol, lane])).toEqual([
            [1, 0],
            [1, 1],
            [2, 0],
        ])
    })

    test('일정이 넷이면 모두 보이고, 여섯이면 셋만 보이고 나머지는 더보기에 들어간다', () => {
        const full = computeWeek(makeDayEvents('2026-03-09', 4))
        expect(full.layouts).toHaveLength(4)
        expect(full.overflowByDay.flat()).toHaveLength(0)
        expect(full.minHeight).toBe(140)

        const crowded = computeWeek(makeDayEvents('2026-03-09', 6))
        expect(crowded.layouts).toHaveLength(3)
        expect(crowded.overflowByDay[1].map(({ title }) => title)).toEqual(['3', '4', '5'])
        expect(crowded.minHeight).toBe(140)
    })

    test('넷째 줄의 긴 일정과 이틀 이상의 더보기가 겹쳐도 같은 일정을 한 번만 센다', () => {
        const longEvents = Array.from({ length: 5 }, (_, index) =>
            makeEvent({ id: String(index), startDate: '2026-03-09', endDate: '2026-03-11', title: String(index) }),
        )
        const { layouts, overflowByDay } = computeWeek(longEvents)
        expect(layouts).toHaveLength(3)
        expect(overflowByDay.map((events) => events.map(({ id }) => id))).toEqual([[], ['3', '4'], ['3', '4'], ['3', '4'], [], [], []])
    })

    test('반복 일정의 한 회차가 더보기로 밀려도 다른 날의 회차는 꼭 한 곳에 나온다', () => {
        const daily = ['2026-03-09', '2026-03-11'].map((date) => makeEvent({ id: 'daily', startDate: date, endDate: date, title: '하' }))
        const events = [...makeDayEvents('2026-03-09', 5), ...makeDayEvents('2026-03-11', 3), ...daily]
        const { layouts, overflowByDay } = computeWeek(events)
        const shownIds = layouts.map(({ event }) => event.occurrenceId)

        expect(overflowByDay[1].map(({ occurrenceId }) => occurrenceId)).toContain('daily:2026-03-09')
        expect(shownIds).not.toContain('daily:2026-03-09')
        expect(shownIds).toContain('daily:2026-03-11')
        expect(overflowByDay[3]).toHaveLength(0)
        expect([...shownIds, ...overflowByDay.flat().map(({ occurrenceId }) => occurrenceId)].toSorted()).toEqual(
            events.map(({ occurrenceId }) => occurrenceId).toSorted(),
        )
    })

    test('시작일, 긴 일정, 종일, 시작 시각, 제목 순서로 줄을 세운다', () => {
        const day = { startDate: '2026-03-09', endDate: '2026-03-09' }
        const events = [
            makeEvent({ id: 'late', ...day, isAllDay: false, startTime: '15:00', endTime: '16:00' }),
            makeEvent({ id: 'early-b', ...day, isAllDay: false, startTime: '09:00', endTime: '10:00', title: '나' }),
            makeEvent({ id: 'early-a', ...day, isAllDay: false, startTime: '09:00', endTime: '10:00', title: '가' }),
            makeEvent({ id: 'all-day', ...day }),
            makeEvent({ id: 'long', startDate: '2026-03-09', endDate: '2026-03-12' }),
            makeEvent({ id: 'before', startDate: '2026-03-08', endDate: '2026-03-09' }),
        ]
        const { layouts, overflowByDay } = computeWeek(events)
        expect([...layouts.map(({ event }) => event.id), ...overflowByDay[1].map(({ id }) => id)]).toEqual([
            'before',
            'long',
            'all-day',
            'early-a',
            'early-b',
            'late',
        ])
        expect(events[0].id).toBe('late')
    })
})
