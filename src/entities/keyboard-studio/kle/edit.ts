import { tryParseKleRows } from '@entities/keyboard-studio/kle/format'
import { cloneKey, createDefaultKey, createEmptyLabelSlots } from '@entities/keyboard-studio/kle/key'
import { LayoutLimitError, parseKle } from '@entities/keyboard-studio/kle/parse'
import type { KeysEdit } from '@entities/keyboard-studio/kle/studio-document'
import type { KleKey } from '@entities/keyboard-studio/kle/types'

export const MIN_KEY_SIZE_U = 0.25
export const CLIPBOARD_OFFSET_U = 0.25
export const EMPTY_CLIPBOARD_MESSAGE = 'Clipboard has no keys to paste'

const offsetKey = (key: KleKey, deltaX: number, deltaY: number): KleKey => ({
    ...cloneKey(key),
    x: key.x + deltaX,
    y: key.y + deltaY,
    rotationX: key.rotationAngle !== 0 ? key.rotationX + deltaX : key.rotationX,
    rotationY: key.rotationAngle !== 0 ? key.rotationY + deltaY : key.rotationY,
})

export const setKeySize = (key: KleKey, { width = key.width, height = key.height }: Partial<Pick<KleKey, 'width' | 'height'>>): KleKey => ({
    ...key,
    width,
    height,
    width2: key.width2 === key.width ? width : key.width2,
    height2: key.height2 === key.height ? height : key.height2,
})

const resizeKey = (key: KleKey, deltaWidth: number, deltaHeight: number) =>
    setKeySize(key, {
        width: Math.max(MIN_KEY_SIZE_U, key.width + deltaWidth),
        height: Math.max(MIN_KEY_SIZE_U, key.height + deltaHeight),
    })

const makeInheritedKey = (anchor: KleKey): KleKey => ({
    ...cloneKey(anchor),
    x: anchor.x + anchor.width,
    width: 1,
    height: 1,
    x2: 0,
    y2: 0,
    width2: 1,
    height2: 1,
    labels: createEmptyLabelSlots(),
    textColor: createEmptyLabelSlots(),
    textSize: createEmptyLabelSlots(),
    decal: false,
    stepped: false,
    nub: false,
})

const appendOffsetKeys = (keys: KleKey[], added: readonly KleKey[]) => ({
    keys: [...keys, ...added.map((key) => offsetKey(key, CLIPBOARD_OFFSET_U, CLIPBOARD_OFFSET_U))],
    selection: added.map((_, index) => keys.length + index),
})

export const updateSelection =
    (updater: (key: KleKey) => KleKey): KeysEdit =>
    (keys, selection) => {
        if (selection.length === 0) return null
        const selected = new Set(selection)
        return { keys: keys.map((key, index) => (selected.has(index) ? updater(key) : key)), selection: [...selection] }
    }

export const translateSelection = (deltaX: number, deltaY: number) => updateSelection((key) => offsetKey(key, deltaX, deltaY))

export const resizeSelection = (deltaWidth: number, deltaHeight: number) => updateSelection((key) => resizeKey(key, deltaWidth, deltaHeight))

export const deleteSelection: KeysEdit = (keys, selection) => {
    if (selection.length === 0) return null
    const selected = new Set(selection)
    return { keys: keys.filter((_, index) => !selected.has(index)), selection: [] }
}

export const duplicateSelection: KeysEdit = (keys, selection) =>
    selection.length === 0
        ? null
        : appendOffsetKeys(
              keys,
              selection.map((index) => keys[index]),
          )

export const addKey: KeysEdit = (keys, selection) => {
    const anchor = keys.at(selection.at(-1) ?? -1)
    return { keys: [...keys, anchor ? makeInheritedKey(anchor) : createDefaultKey()], selection: [keys.length] }
}

export const pasteKeys =
    (pasted: readonly KleKey[]): KeysEdit =>
    (keys) =>
        pasted.length === 0 ? null : appendOffsetKeys(keys, pasted)

export const parseFragmentKeys = (text: string) => {
    const rows = tryParseKleRows(text)
    if (!rows) return { ok: false as const, error: EMPTY_CLIPBOARD_MESSAGE }
    for (const candidate of [rows, [rows]]) {
        try {
            const { keys } = parseKle(candidate)
            return keys.length > 0 ? { ok: true as const, keys } : { ok: false as const, error: EMPTY_CLIPBOARD_MESSAGE }
        } catch (error) {
            if (error instanceof LayoutLimitError) return { ok: false as const, error: error.message }
        }
    }
    return { ok: false as const, error: EMPTY_CLIPBOARD_MESSAGE }
}
