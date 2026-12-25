import { describe, expect, test } from 'bun:test'
import { createSelectionRect, findKeyIndexAt, findKeyIndicesInRect, mergeIndices, toggleIndex } from '@features/keyboard-studio/keyboard/canvas-hit'
import { makeKey } from '@tests/support/keyboard-studio/keyboard'

const ISO_ENTER = makeKey({ x: 1, width: 1.25, height: 2, x2: -0.25, width2: 1.5, height2: 1 })

describe('findKeyIndexAt', () => {
    test('returns the topmost key and null outside every key', () => {
        const keys = [makeKey(), makeKey({ x: 0.5 })]

        expect(findKeyIndexAt(keys, { x: 0.25, y: 0.5 })).toBe(0)
        expect(findKeyIndexAt(keys, { x: 0.75, y: 0.5 })).toBe(1)
        expect(findKeyIndexAt(keys, { x: 3, y: 0.5 })).toBeNull()
    })

    test('follows the ISO Enter outline', () => {
        expect(findKeyIndexAt([ISO_ENTER], { x: 0.9, y: 0.5 })).toBe(0)
        expect(findKeyIndexAt([ISO_ENTER], { x: 0.9, y: 1.5 })).toBeNull()
    })

    test('follows a rotated key', () => {
        const key = makeKey({ width: 3, width2: 3, rotationAngle: 90 })

        expect(findKeyIndexAt([key], { x: -0.5, y: 2.5 })).toBe(0)
        expect(findKeyIndexAt([key], { x: 2.5, y: 0.5 })).toBeNull()
    })
})

describe('findKeyIndicesInRect', () => {
    test('selects keys the rectangle touches, contains or lies inside', () => {
        const keys = [makeKey(), makeKey({ x: 1.5 }), makeKey({ x: 5, width: 6, width2: 6 })]

        expect(findKeyIndicesInRect(keys, createSelectionRect({ x: 2.6, y: 2 }, { x: 0.9, y: -1 }))).toEqual([0, 1])
        expect(findKeyIndicesInRect(keys, createSelectionRect({ x: 7, y: 0.4 }, { x: 8, y: 0.6 }))).toEqual([2])
        expect(findKeyIndicesInRect(keys, createSelectionRect({ x: 7, y: -1 }, { x: 8, y: 2 }))).toEqual([2])
    })

    test('ignores the notch of the ISO Enter', () => {
        expect(findKeyIndicesInRect([ISO_ENTER], createSelectionRect({ x: 0.8, y: 1.2 }, { x: 0.95, y: 1.9 }))).toEqual([])
    })
})

test('toggleIndex and mergeIndices keep the selection order', () => {
    expect(toggleIndex([3, 1], 2)).toEqual([3, 1, 2])
    expect(toggleIndex([3, 1], 3)).toEqual([1])
    expect(mergeIndices([3, 1], [1, 2])).toEqual([3, 1, 2])
})
