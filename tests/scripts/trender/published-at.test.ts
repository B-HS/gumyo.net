import { expect, test } from 'bun:test'
import { parsePublishedAt } from '@scripts/trender/published-at'

test.each([
    ['2026-07-01 07:00:00', 'ko', '2026-06-30T22:00:00.000Z'],
    ['2026.7.1 07:00', 'ja', '2026-06-30T22:00:00.000Z'],
    ['2026-07-01', 'ko', '2026-06-30T15:00:00.000Z'],
    ['Wed, 01 Jul 2026 07:00:00', 'ko', '2026-06-30T22:00:00.000Z'],
    ['2026-07-01T07:00:00', 'en', '2026-07-01T07:00:00.000Z'],
] as const)('시간대가 없는 %s 은 %s 의 시간대로 읽는다', (value, lang, expected) => {
    expect(parsePublishedAt(value, lang)).toBe(expected)
})

test.each([
    ['Wed, 01 Jul 2026 07:00:00 JST', '2026-06-30T22:00:00.000Z'],
    ['2026-07-01 07:00:00 KST', '2026-06-30T22:00:00.000Z'],
    ['2026-07-01T07:00:00.123+0900', '2026-06-30T22:00:00.000Z'],
    ['2026-07-01T07:00:00-05:30', '2026-07-01T12:30:00.000Z'],
    ['Wed, 01 Jul 2026 07:00:00 GMT', '2026-07-01T07:00:00.000Z'],
    ['Wed, 01 Jul 2026 07:00:00 +0000 (UTC)', '2026-07-01T07:00:00.000Z'],
    ['Wed, 01 Jul 2026 07:00:00 PDT', '2026-07-01T14:00:00.000Z'],
    ['2026-07-01T07:00Z', '2026-07-01T07:00:00.000Z'],
])('시간대가 있는 %s 은 언어와 상관없이 그 시각이다', (value, expected) => {
    expect(parsePublishedAt(value, 'ko')).toBe(expected)
    expect(parsePublishedAt(value, 'en')).toBe(expected)
})

test('읽을 수 없거나 1000년보다 앞선 값은 시각이 없다', () => {
    for (const value of [null, '', '어제', '2026-13-01', '0001-01-01T00:00:00Z']) expect(parsePublishedAt(value, 'en')).toBeNull()
})

test('미래의 값은 고치지 않는다', () => {
    expect(parsePublishedAt('2999-01-01T00:00:00Z', 'ko')).toBe('2999-01-01T00:00:00.000Z')
})
