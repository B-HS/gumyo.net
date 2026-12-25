import { describe, expect, test } from 'bun:test'
import { createUuidFactory, escapeString, findMatchingParen, formatNumber, replaceNodes } from '@entities/keyboard-studio/kicad/s-expression'

describe('findMatchingParen', () => {
    test('skips parentheses and escaped quotes inside strings', () => {
        const source = String.raw`(a "b \" ) (" (c))tail`
        expect(source.slice(findMatchingParen(source, 0) + 1)).toBe('tail')
    })

    test('returns -1 when the node never closes', () => {
        expect(findMatchingParen('(a (b)', 0)).toBe(-1)
    })
})

describe('replaceNodes', () => {
    test('replaces whole nodes with the exact name only', () => {
        expect(replaceNodes('(pad 1 (at 0 0)) (pads 2) (pad\n3)', 'pad', (node) => `[${node.length}]`)).toBe('[16] (pads 2) [7]')
    })

    test('throws instead of cutting an unbalanced node', () => {
        expect(() => replaceNodes('(pad (at 0 0)', 'pad', () => '')).toThrow()
    })
})

test('escapeString escapes backslashes and quotes', () => {
    expect(escapeString(String.raw`\ "`)).toBe(String.raw`\\ \"`)
})

test('formatNumber keeps six decimals and never prints a negative zero', () => {
    expect([-0, -0.0000001, 1.23456789, 9.5].map(formatNumber)).toEqual(['0', '0', '1.234568', '9.5'])
})

test('createUuidFactory counts from zero for every document', () => {
    const nextUuid = createUuidFactory()
    expect([nextUuid(), nextUuid(), createUuidFactory()()]).toEqual([
        '00000000-0000-4000-8000-000000000000',
        '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-000000000000',
    ])
})
