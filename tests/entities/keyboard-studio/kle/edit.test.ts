import { describe, expect, test } from 'bun:test'
import {
    addKey,
    deleteSelection,
    duplicateSelection,
    parseFragmentKeys,
    pasteKeys,
    resizeSelection,
    translateSelection,
    updateSelection,
} from '@entities/keyboard-studio/kle/edit'
import { createDefaultKey } from '@entities/keyboard-studio/kle/key'
import { KEY_LIMIT_MESSAGE, MAX_KEY_COUNT, parseKle } from '@entities/keyboard-studio/kle/parse'
import { makeKey } from '@tests/support/keyboard-studio/keyboard'

const EMPTY_MESSAGE = 'Clipboard has no keys to paste'

describe('selection edits', () => {
    test('return null when nothing is selected', () => {
        const keys = [makeKey()]
        const edits = [translateSelection(1, 1), resizeSelection(1, 1), deleteSelection, duplicateSelection, updateSelection((key) => key)]
        for (const edit of edits) expect(edit(keys, [])).toBe(null)
    })

    test('translate moves the rotation origin only for rotated keys', () => {
        const keys = [makeKey(), makeKey({ x: 1, rotationAngle: 15, rotationX: 1 }), makeKey({ x: 5 })]
        const result = translateSelection(1, 2)(keys, [0, 1])
        expect(result?.keys[0]).toMatchObject({ x: 1, y: 2, rotationX: 0, rotationY: 0 })
        expect(result?.keys[1]).toMatchObject({ x: 2, y: 2, rotationX: 2, rotationY: 2 })
        expect(result?.keys[2]).toBe(keys[2])
        expect(result?.selection).toEqual([0, 1])
    })

    test('resize keeps the minimum size and a separate secondary rectangle', () => {
        const keys = [makeKey({ width: 0.5, width2: 0.5 }), makeKey({ width: 1.25, width2: 1.5, height: 2, height2: 1 })]
        const result = resizeSelection(-0.5, 0.25)(keys, [0, 1])
        expect(result?.keys[0]).toMatchObject({ width: 0.25, width2: 0.25, height: 1.25, height2: 1.25 })
        expect(result?.keys[1]).toMatchObject({ width: 0.75, width2: 1.5, height: 2.25, height2: 1 })
    })

    test('delete removes the selected keys', () => {
        const keys = [makeKey(), makeKey({ x: 1 }), makeKey({ x: 2 })]
        expect(deleteSelection(keys, [0, 2])).toEqual({ keys: [keys[1]], selection: [] })
    })

    test('duplicate and paste append offset copies and select them', () => {
        const keys = [makeKey(), makeKey({ x: 1 })]
        const duplicated = duplicateSelection(keys, [1])
        expect(duplicated?.keys[2]).toMatchObject({ x: 1.25, y: 0.25 })
        expect(duplicated?.selection).toEqual([2])
        expect(pasteKeys([makeKey(), makeKey({ x: 3 })])(keys, [0])?.selection).toEqual([2, 3])
        expect(pasteKeys([])(keys, [0])).toBe(null)
    })
})

describe('addKey', () => {
    test('places a blank key after the last selected key and inherits its color', () => {
        const keys = [makeKey({ width: 2, color: '#123456', decal: true, labels: ['A'] }), makeKey({ x: 9 })]
        const result = addKey(keys, [0])
        expect(result?.keys[2]).toMatchObject({ x: 2, width: 1, color: '#123456', decal: false })
        expect(result?.keys[2].labels.every((label) => label === null)).toBe(true)
        expect(result?.selection).toEqual([2])
    })

    test('uses the last key without a selection and a default key in an empty layout', () => {
        expect(addKey([makeKey(), makeKey({ x: 4 })], [])?.keys[2].x).toBe(5)
        expect(addKey([], [])).toEqual({ keys: [createDefaultKey()], selection: [0] })
    })
})

describe('parseFragmentKeys', () => {
    test('reads full layouts, bare rows and a single row', () => {
        for (const text of ['[["A","B"]]', '["A"],["B"]', '["A","B"]', '[{"w":2},"A","B"]']) {
            const result = parseFragmentKeys(text)
            expect(result.ok && result.keys.length).toBe(2)
        }
        expect(parseFragmentKeys('[["A"]]')).toEqual({ ok: true, keys: parseKle([['A']]).keys })
    })

    test('reports text without keys', () => {
        for (const text of ['hello', '{}', '[]', '[[]]', '[5]']) expect(parseFragmentKeys(text)).toEqual({ ok: false, error: EMPTY_MESSAGE })
    })

    test('reports the key limit for rows and for a single row', () => {
        const row = new Array(MAX_KEY_COUNT + 1).fill('A')
        expect(parseFragmentKeys(JSON.stringify([row]))).toEqual({ ok: false, error: KEY_LIMIT_MESSAGE })
        expect(parseFragmentKeys(JSON.stringify(row))).toEqual({ ok: false, error: KEY_LIMIT_MESSAGE })
    })
})
