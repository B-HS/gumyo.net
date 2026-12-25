import { describe, expect, test } from 'bun:test'
import {
    cloneKey,
    createDefaultKey,
    createDefaultMetadata,
    createEmptyLabelSlots,
    LABEL_SLOT_COUNT,
    toLabelSlots,
} from '@entities/keyboard-studio/kle/key'
import { parseKle } from '@entities/keyboard-studio/kle/parse'

describe('label slots', () => {
    test('fills missing slots with null and drops extra values', () => {
        expect(createEmptyLabelSlots()).toEqual(new Array(LABEL_SLOT_COUNT).fill(null))
        expect(toLabelSlots(['A', undefined, 'C'])).toEqual(['A', null, 'C', ...new Array(LABEL_SLOT_COUNT - 3).fill(null)])
        expect(toLabelSlots(new Array(LABEL_SLOT_COUNT + 1).fill('A'))).toHaveLength(LABEL_SLOT_COUNT)
    })
})

describe('default values', () => {
    test('match an empty key and an empty layout read by the parser', () => {
        expect(parseKle([['']])).toEqual({ meta: createDefaultMetadata(), keys: [createDefaultKey()] })
    })
})

describe('cloneKey', () => {
    test('does not share nested values', () => {
        const key = createDefaultKey()
        const clone = cloneKey(key)
        expect(clone).toEqual(key)
        expect(clone.labels).not.toBe(key.labels)
        expect(clone.textColor).not.toBe(key.textColor)
        expect(clone.textSize).not.toBe(key.textSize)
        expect(clone.defaults).not.toBe(key.defaults)
    })
})
