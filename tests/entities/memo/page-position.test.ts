import { describe, expect, test } from 'bun:test'
import { comparePositions, createPositionAfter, createPositionBetween } from '@entities/memo/page/page-position'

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

describe('createPositionBetween', () => {
    test.each([
        [null, null, 'a0'],
        [null, 'a0', 'Zz'],
        [null, 'Zz', 'Zy'],
        ['a0', null, 'a1'],
        ['a1', null, 'a2'],
        ['a0', 'a1', 'a0V'],
        ['a1', 'a2', 'a1V'],
        ['a0V', 'a1', 'a0l'],
        ['Zz', 'a0', 'ZzV'],
        ['Zz', 'a1', 'a0'],
        [null, 'Y00', 'Xzzz'],
        ['bzz', null, 'c000'],
        ['a0', 'a0V', 'a0G'],
        ['a0', 'a0G', 'a08'],
        ['b125', 'b129', 'b127'],
        ['a0', 'a1V', 'a1'],
        ['Zz', 'a01', 'a0'],
        [null, 'a0V', 'a0'],
        [null, 'b999', 'b99'],
    ])('creates a place between %p and %p', (after, before, position) => {
        expect(createPositionBetween(after, before)).toBe(position)
    })

    test('there is always room for one more', () => {
        const last = Array.from({ length: 200 }).reduce<string>((before) => {
            const position = createPositionBetween('a0', before)
            expect(comparePositions('a0', position)).toBe(-1)
            expect(comparePositions(position, before)).toBe(-1)
            return position
        }, 'a1')

        expect(last.startsWith('a0')).toBe(true)
    })
})

test('compares by the bytes and not by a locale', () => {
    expect(['aa', 'aZ', 'a9'].toSorted(comparePositions)).toEqual(['a9', 'aZ', 'aa'])
})
