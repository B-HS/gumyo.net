import { expect, test } from 'bun:test'
import { getLatestModifiedAt } from '@features/blog/seo/get-latest-modified-at'

const OLD = '2026-12-01T00:00:00.000Z'
const MIDDLE = '2026-12-10T00:00:00.000Z'
const LATE = '2026-12-20T00:00:00.000Z'

test('글이 없으면 값이 없다', () => {
    expect(getLatestModifiedAt([])).toBeUndefined()
})

test('발행한 뒤 고친 글은 고친 때를 쓴다', () => {
    expect(
        getLatestModifiedAt([
            { publishedAt: OLD, updatedAt: LATE },
            { publishedAt: MIDDLE, updatedAt: MIDDLE },
        ]),
    ).toBe(LATE)
})

test('예약했다가 공개된 글은 발행한 때를 쓴다', () => {
    expect(
        getLatestModifiedAt([
            { publishedAt: LATE, updatedAt: OLD },
            { publishedAt: OLD, updatedAt: MIDDLE },
        ]),
    ).toBe(LATE)
})
