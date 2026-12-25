import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import {
    exceedsGeometryLimit,
    GEOMETRY_LIMIT_MESSAGE,
    KEY_LIMIT_MESSAGE,
    MAX_KEY_COUNT,
    parseKle,
    parseKleText,
} from '@entities/keyboard-studio/kle/parse'
import { serializeKle, sortKleKeys } from '@entities/keyboard-studio/kle/serialize'
import type { KleKey, KleKeyboard, KleMetadata } from '@entities/keyboard-studio/kle/types'

const HISTORY_LIMIT = 100

export type StudioDocument = {
    rawJson: string
    parsedJson: string | null
    keyboard: KleKeyboard | null
    selectedIndices: readonly number[]
    error: string | null
    undoStack: readonly string[]
    redoStack: readonly string[]
    viewResetToken: number
}

export type KeysEdit = (keys: KleKey[], selection: readonly number[]) => { keys: KleKey[]; selection: number[] } | null

export type KeysEditResult = { document: StudioDocument; error: string | null }

const pushSnapshot = (stack: readonly string[], text: string) => [...stack, text].slice(-HISTORY_LIMIT)

const isSameSelection = (left: readonly number[], right: readonly number[]) =>
    left.length === right.length && left.every((value, index) => value === right[index])

export const selectKeys = (document: StudioDocument, indices: readonly number[]): StudioDocument =>
    isSameSelection(document.selectedIndices, indices) ? document : { ...document, selectedIndices: [...indices] }

export const changeText = (document: StudioDocument, rawJson: string): StudioDocument =>
    rawJson === document.rawJson ? document : { ...document, rawJson }

export const parseText = (document: StudioDocument): StudioDocument => {
    if (document.rawJson === document.parsedJson) return document
    const result = parseKleText(document.rawJson)
    if (!result.ok) return { ...document, parsedJson: document.rawJson, error: result.error }
    return {
        ...document,
        parsedJson: document.rawJson,
        keyboard: result.keyboard,
        selectedIndices: document.selectedIndices.filter((index) => index < result.keyboard.keys.length),
        error: null,
    }
}

export const createStudioDocument = (rawJson: string): StudioDocument =>
    parseText({
        rawJson,
        parsedJson: null,
        keyboard: null,
        selectedIndices: [],
        error: null,
        undoStack: [],
        redoStack: [],
        viewResetToken: 0,
    })

const commitKeyboard = (document: StudioDocument, current: KleKeyboard, next: KleKeyboard, selection: readonly number[]): StudioDocument => {
    const rows = serializeKle(next)
    const rawJson = formatKleJson(rows)
    const isUnchanged = rawJson === formatKleJson(serializeKle(current))
    const positionByKey = new Map(sortKleKeys(next.keys).map((key, position) => [key, position]))
    const sortedSelection = selection
        .map((index) => positionByKey.get(next.keys[index]))
        .filter((position) => position !== undefined)
        .sort((left, right) => left - right)

    if (isUnchanged) {
        const indexByKey = new Map(current.keys.map((key, index) => [key, index]))
        const sortedKeys = sortKleKeys(current.keys)
        const currentSelection = sortedSelection
            .map((position) => indexByKey.get(sortedKeys[position]))
            .filter((index) => index !== undefined)
            .sort((left, right) => left - right)
        return selectKeys(document, currentSelection)
    }

    return {
        ...document,
        rawJson,
        parsedJson: rawJson,
        keyboard: parseKle(rows),
        selectedIndices: sortedSelection,
        error: null,
        undoStack: pushSnapshot(document.undoStack, document.rawJson),
        redoStack: [],
    }
}

export const editKeys = (document: StudioDocument, edit: KeysEdit): KeysEditResult => {
    const current = parseText(document)
    if (!current.keyboard) return { document: current, error: null }
    const result = edit(current.keyboard.keys, current.selectedIndices)
    if (!result) return { document: current, error: null }
    if (result.keys.length > MAX_KEY_COUNT) return { document, error: KEY_LIMIT_MESSAGE }
    if (result.keys.some(exceedsGeometryLimit)) return { document, error: GEOMETRY_LIMIT_MESSAGE }
    const next = { meta: current.keyboard.meta, keys: result.keys }
    return { document: commitKeyboard(current, current.keyboard, next, result.selection), error: null }
}

export const editMetadata = (document: StudioDocument, meta: KleMetadata): StudioDocument => {
    const current = parseText(document)
    if (!current.keyboard) return current
    return commitKeyboard(current, current.keyboard, { meta, keys: current.keyboard.keys }, current.selectedIndices)
}

const restoreText = (document: StudioDocument, rawJson: string) =>
    parseText({ ...document, rawJson, selectedIndices: [], viewResetToken: document.viewResetToken + 1 })

export const loadText = (document: StudioDocument, rawJson: string): StudioDocument => {
    if (rawJson === document.rawJson) return restoreText(document, rawJson)
    return restoreText({ ...document, undoStack: pushSnapshot(document.undoStack, document.rawJson), redoStack: [] }, rawJson)
}

export const undo = (document: StudioDocument): StudioDocument => {
    const previous = document.undoStack.at(-1)
    if (previous === undefined) return document
    return restoreText(
        { ...document, undoStack: document.undoStack.slice(0, -1), redoStack: pushSnapshot(document.redoStack, document.rawJson) },
        previous,
    )
}

export const redo = (document: StudioDocument): StudioDocument => {
    const next = document.redoStack.at(-1)
    if (next === undefined) return document
    return restoreText(
        { ...document, undoStack: pushSnapshot(document.undoStack, document.rawJson), redoStack: document.redoStack.slice(0, -1) },
        next,
    )
}
