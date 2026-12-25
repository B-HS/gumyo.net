import { expect, test } from 'bun:test'
import { formatUpdatedDate } from '@features/blog/post/format-updated-date'

const PUBLISHED_AT = '2026-12-24T14:00:00.000Z'

test('발행한 뒤 다른 날에 고치면 한국 날짜로 보인다', () => {
    expect(formatUpdatedDate(PUBLISHED_AT, '2026-12-24T15:00:00.000Z')).toBe('2026.12.25')
})

test('같은 날 고쳤거나 발행보다 먼저 고친 예약 글은 보이지 않는다', () => {
    expect(formatUpdatedDate(PUBLISHED_AT, '2026-12-24T14:59:00.000Z')).toBeUndefined()
    expect(formatUpdatedDate(PUBLISHED_AT, '2026-12-20T00:00:00.000Z')).toBeUndefined()
})

test('발행일이나 수정 시각이 없으면 보이지 않는다', () => {
    expect(formatUpdatedDate(null, PUBLISHED_AT)).toBeUndefined()
    expect(formatUpdatedDate(PUBLISHED_AT)).toBeUndefined()
})
