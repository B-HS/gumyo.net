import { describe, expect, test } from 'bun:test'
import { comparePositions, createPositionAfter } from '@entities/memo/page/page-position'

describe('createPositionAfter', () => {
    test.each([
        [null, 'a0'],
        ['a0', 'a1'],
        ['a9', 'aA'],
        ['aZ', 'aa'],
        ['az', 'b00'],
        ['bzz', 'c000'],
        ['a1V', 'a2'],
        ['Zz', 'a0'],
        ['Yzz', 'Z0'],
    ])('creates the place after %p', (last, next) => {
        expect(createPositionAfter(last)).toBe(next)
    })

    test('keeps the order over many places', () => {
        const positions = Array.from({ length: 5000 }).reduce<string[]>((list) => [...list, createPositionAfter(list.at(-1) ?? null)], [])

        expect(positions.toSorted(comparePositions)).toEqual(positions)
        expect(new Set(positions).size).toBe(5000)
    })
})

test('compares by the bytes and not by a locale', () => {
    expect(['aa', 'aZ', 'a9'].toSorted(comparePositions)).toEqual(['a9', 'aZ', 'aa'])
})
