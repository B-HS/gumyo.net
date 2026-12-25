import { describe, expect, test } from 'bun:test'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { moveEvent, resizeEvent } from '@features/calendar/month-grid/event-drag'
import { computeWeekRows, getMonthGridDates, getWeekSegment } from '@features/calendar/month-grid/month-grid'

const EVENT: CalendarOccurrence = {
    id: 'event',
    title: '일정',
    groupId: null,
    startDate: '2026-03-12',
    endDate: '2026-03-17',
    isAllDay: true,
    occurrenceId: 'event:2026-03-12',
    occurrenceDate: '2026-03-12',
}

const OVERNIGHT_EVENT: CalendarOccurrence = { ...EVENT, endDate: '2026-03-14', isAllDay: false, startTime: '22:00', endTime: '08:00' }

describe('moveEvent', () => {
    test('기간의 길이와 시각을 지키고 날수만큼 옮긴다', () => {
        expect(moveEvent({ event: { ...EVENT, isAllDay: false, startTime: '09:00', endTime: '10:00' }, dayDelta: 20 })).toEqual({
            startDate: '2026-04-01',
            endDate: '2026-04-06',
            startTime: '09:00',
            endTime: '10:00',
            isAllDay: false,
        })
        expect(moveEvent({ event: EVENT, dayDelta: -12 })).toMatchObject({ startDate: '2026-02-28', endDate: '2026-03-05' })
    })
})

describe('resizeEvent', () => {
    test('고른 쪽 끝만 옮긴다', () => {
        expect(resizeEvent({ event: EVENT, edge: 'start', date: '2026-03-02' })).toMatchObject({ startDate: '2026-03-02', endDate: '2026-03-17' })
        expect(resizeEvent({ event: EVENT, edge: 'end', date: '2026-03-25' })).toMatchObject({ startDate: '2026-03-12', endDate: '2026-03-25' })
    })

    test('반대쪽 끝을 지나면 하루에서 멈춘다', () => {
        expect(resizeEvent({ event: EVENT, edge: 'start', date: '2026-03-20' })).toMatchObject({ startDate: '2026-03-17', endDate: '2026-03-17' })
        expect(resizeEvent({ event: EVENT, edge: 'end', date: '2026-03-01' })).toMatchObject({ startDate: '2026-03-12', endDate: '2026-03-12' })
    })

    test('끝 시각이 시작 시각보다 이르면 저장할 수 있는 이틀에서 멈춘다', () => {
        expect(resizeEvent({ event: OVERNIGHT_EVENT, edge: 'end', date: '2026-03-12' }).endDate).toBe('2026-03-13')
        expect(resizeEvent({ event: OVERNIGHT_EVENT, edge: 'start', date: '2026-03-14' }).startDate).toBe('2026-03-13')
    })

    test('주를 넘어 줄이면 미리보기의 칸이 저장한 뒤의 막대와 같다', () => {
        const dates = getMonthGridDates('2026-03-01')
        const period = resizeEvent({ event: EVENT, edge: 'end', date: '2026-03-13' })
        const savedRows = computeWeekRows(dates, [{ ...EVENT, ...period }])
        const preview = savedRows.map((row) => getWeekSegment(row.dates, period))

        expect(preview[1]).toEqual({ startCol: 4, span: 2, isStart: true, isEnd: true })
        expect(preview[2]).toBeNull()
        savedRows.forEach(({ layouts }, week) => expect(layouts.map(({ startCol, span }) => [startCol, span])).toEqual(preview[week] ? [[4, 2]] : []))
    })
})
