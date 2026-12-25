import { afterAll, afterEach, beforeAll, describe, expect, setSystemTime, test } from 'bun:test'
import {
    createKstIso,
    formatKstDate,
    formatKstDateTime,
    formatKstIso,
    formatKstTime,
    formatLocalDate,
    formatLocalDateTime,
    getKstYear,
    toKstParts,
} from '@shared/lib/date'

const ORIGINAL_TIME_ZONE = process.env.TZ
const UTC_ISO = '2026-12-22T16:30:05Z'

const useTimeZone = (timeZone: string) => {
    beforeAll(() => {
        process.env.TZ = timeZone
    })

    afterAll(() => {
        if (ORIGINAL_TIME_ZONE === undefined) delete process.env.TZ
        else process.env.TZ = ORIGINAL_TIME_ZONE
    })
}

describe.each(['UTC', 'Asia/Seoul', 'America/New_York'])('서버나 브라우저가 %s 여도', (timeZone) => {
    useTimeZone(timeZone)
    afterEach(() => setSystemTime())

    test('한국 시각으로 보인다', () => {
        expect(formatKstDate(UTC_ISO)).toBe('2026.12.23')
        expect(formatKstDateTime(UTC_ISO)).toBe('2026.12.23 01:30')
        expect(formatKstTime(UTC_ISO)).toBe('01:30')
        expect(formatKstIso(UTC_ISO)).toBe('2026-12-23T01:30:05+09:00')
        expect(toKstParts(UTC_ISO)).toEqual({ year: '2026', month: '12', day: '23', hour: '01', minute: '30', second: '05' })
    })

    test('시간대가 다른 같은 시각은 결과가 같다', () => {
        expect(formatKstIso('2026-12-22T11:30:05-05:00')).toBe(formatKstIso(UTC_ISO))
        expect(formatKstIso('2026-12-23T01:30:05.999+09:00')).toBe(formatKstIso(UTC_ISO))
    })

    test('고른 날짜와 시각은 저장한 뒤에도 같다', () => {
        const iso = createKstIso('2026-12-25', '00:05')

        expect(iso).toBe('2026-12-25T00:05:00+09:00')
        expect(formatKstIso(new Date(iso).toISOString())).toBe(iso)
        expect(formatKstDateTime(iso)).toBe('2026.12.25 00:05')
    })

    test('연도는 한국의 1월 1일 0시에 바뀐다', () => {
        setSystemTime(new Date('2026-12-31T14:59:59Z'))
        expect(getKstYear()).toBe('2026')

        setSystemTime(new Date('2026-12-31T15:00:00Z'))
        expect(getKstYear()).toBe('2027')
    })
})

describe.each([
    { timeZone: 'UTC', date: '2026.12.22', dateTime: '2026.12.22 16:30' },
    { timeZone: 'Asia/Seoul', date: '2026.12.23', dateTime: '2026.12.23 01:30' },
    { timeZone: 'America/New_York', date: '2026.12.22', dateTime: '2026.12.22 11:30' },
    { timeZone: 'Asia/Kolkata', date: '2026.12.22', dateTime: '2026.12.22 22:00' },
])('방문자가 $timeZone 이면', ({ timeZone, date, dateTime }) => {
    useTimeZone(timeZone)

    test('같은 표기를 그 시간대로 보인다', () => {
        expect(formatLocalDate(UTC_ISO)).toBe(date)
        expect(formatLocalDateTime(UTC_ISO)).toBe(dateTime)
    })
})
