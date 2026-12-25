import { describe, expect, test } from 'bun:test'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'

describe('parsePositiveInt', () => {
    test('0 으로 시작하지 않는 양의 정수를 읽는다', () => {
        expect(parsePositiveInt('1')).toBe(1)
        expect(parsePositiveInt('41')).toBe(41)
        expect(parsePositiveInt(String(Number.MAX_SAFE_INTEGER))).toBe(Number.MAX_SAFE_INTEGER)
    })

    test.each(['', '0', '041', '1.0', '-1', '+1', '1e3', ' 1', '1\n', 'abc', '１', '9007199254740992'])('%p 는 받지 않는다', (value) => {
        expect(parsePositiveInt(value)).toBeNull()
    })
})
