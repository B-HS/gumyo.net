import { describe, expect, test } from 'bun:test'
import { formatEventPeriod } from '@features/gumyo/event-period/format-event-period'

const timed = { startDate: '2026-12-25', endDate: '2026-12-25', startTime: '09:00', endTime: '10:00', isAllDay: false }
const allDay = { startDate: '2026-12-25', endDate: '2026-12-25', isAllDay: true }

describe('일정의 시작과 끝', () => {
    test.each([
        ['같은 날이면 날짜를 한 번 적는다', timed, '2026.12.25 09:00 – 10:00'],
        ['시작과 끝이 같으면 시각을 한 번 적는다', { ...timed, endTime: '09:00' }, '2026.12.25 09:00'],
        ['날을 넘기면 끝에 월과 일을 적는다', { ...timed, endDate: '2026-12-26' }, '2026.12.25 09:00 – 12.26 10:00'],
        ['해가 바뀌면 끝에도 연도를 적는다', { ...timed, endDate: '2027-01-01' }, '2026.12.25 09:00 – 2027.01.01 10:00'],
        ['종일 하루는 날짜 하나다', allDay, '2026.12.25'],
        ['종일 여러 날은 날짜만 적는다', { ...allDay, endDate: '2026-12-27' }, '2026.12.25 – 12.27'],
        ['종일이 해를 넘기면 끝에도 연도를 적는다', { ...allDay, endDate: '2027-01-02' }, '2026.12.25 – 2027.01.02'],
        ['시각이 없으면 날짜만 적는다', { ...timed, startTime: undefined, endTime: undefined }, '2026.12.25'],
    ])('%s', (_name, period, expected) => {
        expect(formatEventPeriod(period)).toBe(expected)
    })
})
