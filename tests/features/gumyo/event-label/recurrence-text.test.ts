import { describe, expect, test } from 'bun:test'
import type { CalendarEvent } from '@entities/hub-calendar/hub-calendar.type'
import { formatRecurrence } from '@features/gumyo/event-label/recurrence-text'

const cases: [NonNullable<CalendarEvent['rrule']>, string][] = [
    [{ freq: 'DAILY' }, '매일'],
    [{ freq: 'DAILY', interval: 3 }, '3일마다'],
    [{ freq: 'WEEKLY', interval: 1, byDay: ['MO', 'WE'] }, '매주 월, 수'],
    [{ freq: 'WEEKLY', interval: 2, count: 10 }, '2주마다 / 10회'],
    [{ freq: 'MONTHLY', byDay: ['1MO', '-1FR'] }, '매월 첫째 월, 마지막 금'],
    [{ freq: 'MONTHLY', byMonthDay: [15, -1, -2] }, '매월 15일, 마지막 날, 끝에서 2번째 날'],
    [{ freq: 'YEARLY', byMonth: [3], byMonthDay: [1] }, '매년 3월 1일'],
    [{ freq: 'HOURLY' }, '반복'],
    [{ freq: 'DAILY', until: '언젠가' }, '매일'],
]

describe('formatRecurrence', () => {
    test.each(cases)('%j', (rrule, expected) => {
        expect(formatRecurrence({ rrule })).toBe(expected)
    })

    test('요일, 횟수, 끝나는 날을 한 줄로 적는다', () => {
        const rrule = { freq: 'WEEKLY', byDay: ['MO', 'WE'], count: 10, until: '2026-12-31T09:00:00.000Z' }
        expect(formatRecurrence({ rrule, startTime: '09:00' })).toBe('매주 월, 수 / 10회 / 2026-12-31까지')
    })

    test('나뉜 반복은 끝나는 시각이 시작 시각보다 이르면 전날까지다', () => {
        const rrule = { freq: 'DAILY', until: '2026-12-31T08:59:59.000Z' }
        expect(formatRecurrence({ rrule, startTime: '09:00' })).toBe('매일 / 2026-12-30까지')
        expect(formatRecurrence({ rrule })).toBe('매일 / 2026-12-31까지')
    })

    test('반복하지 않으면 글이 없다', () => {
        expect(formatRecurrence({})).toBeUndefined()
    })
})
