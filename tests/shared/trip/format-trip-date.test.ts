import { describe, expect, test } from 'bun:test'
import { formatDateWithWeekday, formatDayNumber, formatTripDateRange } from '@shared/trip/lib/format-trip-date'

describe('formatTripDateRange', () => {
    test('시작일은 연도까지, 종료일은 월일까지 쓰고 요일을 덧붙인다', () => {
        expect(formatTripDateRange({ startDate: '2026-10-01', endDate: '2026-10-07' })).toBe('2026.10.01 – 10.07 (목–수)')
    })

    test('하루면 날짜와 요일을 한 번만 쓴다', () => {
        expect(formatTripDateRange({ startDate: '2026-10-01', endDate: '2026-10-01' })).toBe('2026.10.01 (목)')
    })

    test('해를 넘기면 종료일에도 연도를 쓴다', () => {
        expect(formatTripDateRange({ startDate: '2026-12-30', endDate: '2027-01-02' })).toBe('2026.12.30 – 2027.01.02 (수–토)')
    })

    test('요일만 화면의 언어를 따른다', () => {
        const range = { startDate: '2026-10-01', endDate: '2026-10-07' }
        expect(formatTripDateRange(range, 'en')).toBe('2026.10.01 – 10.07 (Thu–Wed)')
        expect(formatTripDateRange(range, 'ja')).toBe('2026.10.01 – 10.07 (木–水)')
    })
})

describe('하루와 날짜 번호', () => {
    test('하루는 연도와 요일까지 쓴다', () => {
        expect(formatDateWithWeekday('2026-10-01')).toBe('2026.10.01 (목)')
    })

    test('날짜 번호는 1부터 두 자리로 쓴다', () => {
        expect(formatDayNumber(0)).toBe('01')
        expect(formatDayNumber(9)).toBe('10')
    })
})
