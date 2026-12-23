import { describe, expect, test } from 'bun:test'
import { getNumberRange } from '@lib/number-range'

describe('getNumberRange', () => {
    test('번호대의 양 끝을 같은 구간으로 본다', () => {
        expect(getNumberRange(1).label).toBe('1–10')
        expect(getNumberRange(10).label).toBe('1–10')
        expect(getNumberRange(11).label).toBe('11–20')
        expect(getNumberRange(40).label).toBe('31–40')
        expect(getNumberRange(45).label).toBe('41–45')
    })
})
