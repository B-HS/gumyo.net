import { describe, expect, test } from 'bun:test'
import { addKey, deleteSelection, duplicateSelection, resizeSelection, translateSelection } from '@entities/keyboard-studio/kle/edit'
import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import { GEOMETRY_LIMIT_MESSAGE, KEY_LIMIT_MESSAGE, MAX_KEY_COUNT } from '@entities/keyboard-studio/kle/parse'
import {
    changeText,
    createStudioDocument,
    editKeys,
    editMetadata,
    type KeysEdit,
    loadText,
    parseText,
    redo,
    selectKeys,
    type StudioDocument,
    undo,
} from '@entities/keyboard-studio/kle/studio-document'
import { mirrorKeys } from '@entities/keyboard-studio/kle/tools'

const HISTORY_LIMIT = 100
const HALF_OVER_LIMIT = 501

const createWithKeys = (count: number) => createStudioDocument(formatKleJson([new Array(count).fill('A')]))

const createSelected = (count: number) =>
    selectKeys(
        createWithKeys(count),
        Array.from({ length: count }, (_, index) => index),
    )

const edited = (document: StudioDocument, edit: KeysEdit) => {
    const result = editKeys(document, edit)
    expect(result.error).toBe(null)
    return result.document
}

const legends = (document: StudioDocument) => document.keyboard?.keys.map((key) => key.labels.find((label) => label !== null) ?? '')

const selectedLegends = (document: StudioDocument) => document.selectedIndices.map((index) => legends(document)?.[index])

describe('text', () => {
    test('returns the same document when nothing changed', () => {
        const document = createStudioDocument('[["A"]]')
        expect(changeText(document, document.rawJson)).toBe(document)
        expect(parseText(document)).toBe(document)
        expect(selectKeys(document, [])).toBe(document)
        expect(undo(document)).toBe(document)
        expect(redo(document)).toBe(document)
        expect(editKeys(document, () => null).document).toBe(document)
    })

    test('keeps the last layout while the text is broken and clears the error once it is restored', () => {
        const document = createStudioDocument('[["A"]]')
        const broken = parseText(changeText(document, '[["A"'))
        expect(broken.error).not.toBe(null)
        expect(broken.keyboard).toBe(document.keyboard)
        expect(parseText(broken)).toBe(broken)
        expect(parseText(changeText(broken, '[["A"]]')).error).toBe(null)
    })

    test('drops selected positions that no longer exist', () => {
        const document = selectKeys(createStudioDocument('[["A","B","C"]]'), [0, 2])
        expect(parseText(changeText(document, '[["A","B"]]')).selectedIndices).toEqual([0])
    })

    test('has no layout when the first text is broken', () => {
        const document = createStudioDocument('{{')
        expect(document.keyboard).toBe(null)
        expect(editKeys(document, addKey)).toEqual({ document, error: null })
    })
})

describe('editKeys', () => {
    test('applies the edit to text that was not read yet', () => {
        const document = changeText(createWithKeys(61), '[["X","Y","Z"]]')
        const next = edited(document, addKey)
        expect(legends(next)).toEqual(['X', 'Y', 'Z', ''])
        expect(undo(next).rawJson).toBe('[["X","Y","Z"]]')
    })

    test('reads its own text back to the same layout', () => {
        const next = edited(createWithKeys(3), addKey)
        expect(createStudioDocument(next.rawJson).keyboard).toEqual(next.keyboard)
        expect(parseText(next)).toBe(next)
    })

    test('follows the selected keys through the new order', () => {
        const document = selectKeys(createStudioDocument('[["A","B","C"]]'), [0])
        const next = edited(document, translateSelection(5, 0))
        expect(legends(next)).toEqual(['B', 'C', 'A'])
        expect(selectedLegends(next)).toEqual(['A'])
    })

    test('does not record an edit that changes nothing', () => {
        const document = selectKeys(createStudioDocument('[[{"w":0.25,"h":0.25},"A"]]'), [0])
        const next = edited(document, resizeSelection(-0.25, -0.25))
        expect(next).toBe(document)
        expect(next.undoStack).toEqual([])
    })

    test('keeps the redo history and the text, and only selects, when the layout is unchanged', () => {
        const document = createStudioDocument('[["B"],[{"y":-1,"x":-1},"A"]]')
        const withRedo = undo(edited(document, addKey))
        const next = edited(withRedo, (keys) => ({ keys: [...keys].reverse(), selection: [0] }))
        expect(next.rawJson).toBe(document.rawJson)
        expect(next.redoStack).toBe(withRedo.redoStack)
        expect(selectedLegends(next)).toEqual(['A'])
    })
})

describe('key limit', () => {
    test('rejects duplicating and mirroring past the limit without touching the document', () => {
        const document = createSelected(HALF_OVER_LIMIT)
        const mirror: KeysEdit = (keys, selection) => ({ keys: mirrorKeys(keys, selection, 'horizontal'), selection: [] })
        for (const edit of [duplicateSelection, mirror]) {
            const result = editKeys(document, edit)
            expect(result.document).toBe(document)
            expect(result.error).toBe(KEY_LIMIT_MESSAGE)
        }
    })

    test('allows the last key and rejects the next one', () => {
        const full = edited(createWithKeys(MAX_KEY_COUNT - 1), addKey)
        expect(full.keyboard?.keys).toHaveLength(MAX_KEY_COUNT)
        const result = editKeys(full, addKey)
        expect(result.document).toBe(full)
        expect(result.error).toBe(KEY_LIMIT_MESSAGE)
    })
})

describe('geometry limit', () => {
    test('rejects moving a key past the limit without touching the document', () => {
        const document = selectKeys(createStudioDocument('[[{"x":10000},"A"]]'), [0])
        const result = editKeys(document, translateSelection(1, 0))
        expect(result.document).toBe(document)
        expect(result.error).toBe(GEOMETRY_LIMIT_MESSAGE)
    })
})

describe('editMetadata', () => {
    test('records a change once and keeps the same keys selected', () => {
        const document = selectKeys(createStudioDocument('[["B"],[{"y":-1,"x":-1},"A"]]'), [0])
        if (!document.keyboard) throw new Error('missing layout')
        const next = editMetadata(document, { ...document.keyboard.meta, name: 'Board' })
        expect(next.keyboard?.meta.name).toBe('Board')
        expect(selectedLegends(next)).toEqual(['B'])
        expect(next.undoStack).toEqual([document.rawJson])
        if (!next.keyboard) throw new Error('missing layout')
        expect(editMetadata(next, { ...next.keyboard.meta })).toBe(next)
    })
})

describe('history', () => {
    test('undo and redo restore the text, clear the selection and reset the view', () => {
        const document = createSelected(2)
        const removed = edited(document, deleteSelection)
        const undone = undo(removed)
        expect(undone.rawJson).toBe(document.rawJson)
        expect(undone.keyboard).toEqual(document.keyboard)
        expect(undone.selectedIndices).toEqual([])
        expect(undone.viewResetToken).toBe(removed.viewResetToken + 1)
        const redone = redo(undone)
        expect(redone.rawJson).toBe(removed.rawJson)
        expect(redone.undoStack).toEqual(removed.undoStack)
        expect(redone.redoStack).toEqual([])
    })

    test('an edit clears the redo history', () => {
        const undone = undo(edited(createWithKeys(1), addKey))
        expect(undone.redoStack).toHaveLength(1)
        expect(edited(undone, addKey).redoStack).toEqual([])
    })

    test('keeps the newest entries up to the limit', () => {
        const texts = Array.from({ length: HISTORY_LIMIT + 2 }, (_, index) => `[["${index}"]]`)
        const document = texts.reduce(loadText, createStudioDocument('[["first"]]'))
        expect(document.undoStack).toEqual(texts.slice(1, -1))
    })

    test('loading broken text keeps the last layout and can be undone', () => {
        const document = createSelected(1)
        const loaded = loadText(document, '{{')
        expect(loaded.error).not.toBe(null)
        expect(loaded.keyboard).toBe(document.keyboard)
        expect(loaded.selectedIndices).toEqual([])
        expect(undo(loaded)).toMatchObject({ rawJson: document.rawJson, error: null })
    })

    test('loading the current text again resets the view without a history entry', () => {
        const document = createSelected(1)
        const loaded = loadText(document, document.rawJson)
        expect(loaded.undoStack).toEqual([])
        expect(loaded.selectedIndices).toEqual([])
        expect(loaded.viewResetToken).toBe(document.viewResetToken + 1)
    })
})
