import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test'
import { formatDateTime, formatRelativeTime } from '@shared/mail/lib/format-date'

const NOW = new Date(2026, 11, 25, 15, 0)
const THREE_HOURS_AGO = new Date(2026, 11, 25, 12, 0)

beforeEach(() => {
    setSystemTime(NOW)
})

afterEach(() => {
    setSystemTime()
})

describe('formatRelativeTime', () => {
    test.each([
        ['ko', '약 3시간 전'],
        ['en', 'about 3 hours ago'],
        ['fr', 'about 3 hours ago'],
    ])('%s', (locale, text) => {
        expect(formatRelativeTime(THREE_HOURS_AGO.toISOString(), locale)).toBe(text)
    })
})

describe('formatDateTime', () => {
    test.each([
        ['ko', '2026.12.25 15:00'],
        ['en', 'Dec 25, 2026, 3:00 PM'],
    ])('%s', (locale, text) => {
        expect(formatDateTime(NOW, locale)).toBe(text)
    })

    test('받은 형식을 쓴다', () => {
        expect(formatDateTime(NOW, 'ko', 'yyyy-MM-dd')).toBe('2026-12-25')
    })
})
