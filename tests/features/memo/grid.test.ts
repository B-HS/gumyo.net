import { describe, expect, test } from 'bun:test'
import { createSingleRange, findBounds, findNextCell, getGridStep, isWithinBounds, moveCell } from '@features/memo/database/grid-range'
import { readGridText, writeGridText } from '@features/memo/database/grid-text'

const SHAPE = { rowIds: ['r1', 'r2', 'r3'], propertyIds: ['a', 'b', 'c'] }
const cell = (rowId: string, propertyId: string) => ({ rowId, propertyId })

describe('chosen cells', () => {
    test('two corners make a range in either direction', () => {
        const bounds = findBounds(SHAPE, { from: cell('r3', 'b'), to: cell('r2', 'a') })

        expect(bounds).toEqual({ top: 1, bottom: 2, start: 0, end: 1 })
        expect(isWithinBounds(bounds, 1, 1)).toBe(true)
        expect(isWithinBounds(bounds, 0, 1)).toBe(false)
        expect(findBounds(SHAPE, createSingleRange(cell('gone', 'a')))).toBeNull()
    })

    test.each([
        ['ArrowDown', false, cell('r3', 'b')],
        ['ArrowUp', true, cell('r1', 'b')],
        ['ArrowRight', true, cell('r2', 'c')],
        ['Home', false, cell('r2', 'a')],
        ['End', true, cell('r3', 'c')],
        ['PageDown', false, cell('r3', 'b')],
    ])('%s with the modifier key %p', (key, isToEdge, expected) => {
        const step = getGridStep(key, isToEdge)
        expect(step === null ? null : moveCell(SHAPE, cell('r2', 'b'), step)).toEqual(expected)
    })

    test('Tab goes on to the next row, and ends with the grid', () => {
        expect(getGridStep('Tab', false)).toBeNull()
        expect(findNextCell(SHAPE, cell('r1', 'c'), 1)).toEqual(cell('r2', 'a'))
        expect(findNextCell(SHAPE, cell('r1', 'a'), -1)).toBeNull()
        expect(findNextCell(SHAPE, cell('r3', 'c'), 1)).toBeNull()
    })
})

describe('the clipboard', () => {
    test('cells with lines, tabs and quotes come back as they were', () => {
        const rows = [
            ['이름', '한 줄\n두 줄'],
            ['"따옴표"', 'a\tb'],
            ['', '끝'],
        ]

        expect(readGridText(writeGridText(rows))).toEqual(rows)
    })

    test('reads what spreadsheets write', () => {
        expect(readGridText('a\tb\r\nc\td\r\n')).toEqual([
            ['a', 'b'],
            ['c', 'd'],
        ])
        expect(readGridText('a\t""\tb')).toEqual([['a', '', 'b']])
        expect(readGridText('5" 화면')).toEqual([['5" 화면']])
    })
})
