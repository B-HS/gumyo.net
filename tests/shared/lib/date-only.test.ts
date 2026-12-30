import { afterAll, afterEach, beforeAll, describe, expect, setSystemTime, test } from 'bun:test'
import {
    addDaysToDateOnly,
    countDaysBetweenDateOnly,
    formatDateOnly,
    formatDateOnlyMonthDay,
    formatDateOnlyRange,
    fromDateOnly,
    getMonthStart,
    getTodayDateOnly,
    isDateOnly,
    toDateOnly,
} from '@shared/lib/date-only'

const ORIGINAL_TIME_ZONE = process.env.TZ
const INVALID_VALUES = [
    '',
    '2026',
    '2026-12',
    '2026-2-3',
    '2026-02-31',
    '2026-13-01',
    '2027-02-29',
    '20260203',
    '2026.02.03',
    '2026-02-03T00:00:00Z',
    'today',
]

describe('isDateOnly', () => {
    test('있는 날짜만 참이다', () => {
        expect(['2026-01-01', '2028-02-29', '2026-12-31', '0050-01-01'].map(isDateOnly)).toEqual(Array(4).fill(true))
        expect(INVALID_VALUES.map(isDateOnly)).toEqual(INVALID_VALUES.map(() => false))
    })
})

describe.each([
    { timeZone: 'UTC', offsetMinutes: 0 },
    { timeZone: 'Asia/Seoul', offsetMinutes: -540 },
    { timeZone: 'America/New_York', offsetMinutes: 300 },
])('$timeZone 에서', ({ timeZone, offsetMinutes }) => {
    beforeAll(() => {
        process.env.TZ = timeZone
    })

    afterAll(() => {
        if (ORIGINAL_TIME_ZONE === undefined) delete process.env.TZ
        else process.env.TZ = ORIGINAL_TIME_ZONE
    })

    test('시험의 시간대가 바뀌어 있다', () => {
        expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(offsetMinutes)
    })

    test('그 기기의 자정으로 바꾸고 다시 같은 날짜로 돌아온다', () => {
        const date = fromDateOnly('2026-03-15')

        expect([date?.getFullYear(), date?.getMonth(), date?.getDate(), date?.getHours()]).toEqual([2026, 2, 15, 0])
        ;['2026-01-01', '2026-03-08', '2028-02-29', '2026-12-31', '0050-01-01'].forEach((value) => {
            expect(toDateOnly(fromDateOnly(value) ?? new Date(0))).toBe(value)
        })
    })

    test('그 기기의 하루가 끝나기 직전도 같은 날짜다', () => {
        expect(toDateOnly(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05')
    })

    test('날짜를 더하고 빼도 월말과 연말, 서머타임을 넘긴다', () => {
        expect(addDaysToDateOnly('2026-10-31', 1)).toBe('2026-11-01')
        expect(addDaysToDateOnly('2026-12-31', 1)).toBe('2027-01-01')
        expect(addDaysToDateOnly('2028-02-28', 1)).toBe('2028-02-29')
        expect(addDaysToDateOnly('2027-02-28', 1)).toBe('2027-03-01')
        expect(addDaysToDateOnly('2026-03-01', -1)).toBe('2026-02-28')
        expect(addDaysToDateOnly('2026-03-08', 1)).toBe('2026-03-09')
        expect(addDaysToDateOnly('2026-11-01', 1)).toBe('2026-11-02')
        expect(addDaysToDateOnly('2026-11-01', 0)).toBe('2026-11-01')
    })

    test('두 날짜 사이의 날수를 월말, 연말, 서머타임과 관계없이 센다', () => {
        expect(countDaysBetweenDateOnly('2026-03-07', '2026-03-09')).toBe(2)
        expect(countDaysBetweenDateOnly('2026-12-31', '2027-01-01')).toBe(1)
        expect(countDaysBetweenDateOnly('2028-03-01', '2028-02-28')).toBe(-2)
        expect(countDaysBetweenDateOnly('2026-11-01', '2026-11-01')).toBe(0)
    })
})

describe('fromDateOnly', () => {
    test('값이 없거나 틀리면 잘못된 Date 대신 undefined 를 준다', () => {
        expect([null, undefined, ...INVALID_VALUES].map(fromDateOnly)).toEqual(Array(INVALID_VALUES.length + 2).fill(undefined))
    })
})

describe('getTodayDateOnly', () => {
    afterEach(() => setSystemTime())

    test.each([
        { now: '2026-12-24T14:59:59Z', seoul: '2026-12-24', utc: '2026-12-24' },
        { now: '2026-12-24T15:00:00Z', seoul: '2026-12-25', utc: '2026-12-24' },
        { now: '2026-12-31T23:59:59Z', seoul: '2027-01-01', utc: '2026-12-31' },
    ])('$now 의 날짜를 시간대마다 구한다', ({ now, seoul, utc }) => {
        setSystemTime(new Date(now))

        expect(getTodayDateOnly('Asia/Seoul')).toBe(seoul)
        expect(getTodayDateOnly('UTC')).toBe(utc)
    })
})

describe('날짜 표기', () => {
    test('점으로 잇는다', () => {
        expect(formatDateOnly('2026-10-01')).toBe('2026.10.01')
        expect(formatDateOnlyMonthDay('2026-10-01')).toBe('10.01')
    })

    test('기간은 끝의 연도를 빼고, 해가 바뀌면 연도까지, 하루면 한 번만 적는다', () => {
        expect(formatDateOnlyRange({ startDate: '2026-10-01', endDate: '2026-10-07' })).toBe('2026.10.01 – 10.07')
        expect(formatDateOnlyRange({ startDate: '2026-12-30', endDate: '2027-01-02' })).toBe('2026.12.30 – 2027.01.02')
        expect(formatDateOnlyRange({ startDate: '2026-10-01', endDate: '2026-10-01' })).toBe('2026.10.01')
    })
})

describe('getMonthStart', () => {
    test.each([
        ['2026-03-15', 1, '2026-04-01'],
        ['2026-03-15', -1, '2026-02-01'],
        ['2026-12-15', 1, '2027-01-01'],
        ['2026-01-15', -1, '2025-12-01'],
        ['2026-01-31', 1, '2026-02-01'],
    ])('%s 에서 %i 달을 옮기면 %s 이다', (month, count, expected) => {
        expect(getMonthStart(month, count)).toBe(expected)
    })
})
