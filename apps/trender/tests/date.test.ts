import { describe, expect, test } from 'bun:test'
import { formatKstDate, formatKstDateTime } from '@lib/date'

describe('KST 날짜 표시', () => {
    test('UTC 시각을 한국 시각으로 바꾼다', () => {
        expect(formatKstDate('2026-12-22 16:30:00')).toBe('2026-12-23')
        expect(formatKstDateTime('2026-12-22 16:30:00')).toBe('12-23 01:30')
    })

    test('값이 없으면 빈 문자열을 준다', () => {
        expect(formatKstDateTime(null)).toBe('')
    })
})
