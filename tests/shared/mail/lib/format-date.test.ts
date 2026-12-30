import { expect, test } from 'bun:test'
import { formatDateTime } from '@shared/mail/lib/format-date'

test.each([
    ['ko', '2026.12.25 15:00'],
    ['en', 'Dec 25, 2026, 3:00 PM'],
    ['fr', 'Dec 25, 2026, 3:00 PM'],
])('%s 표기로 쓴다', (locale, text) => {
    expect(formatDateTime(new Date(2026, 11, 25, 15, 0), locale)).toBe(text)
})
