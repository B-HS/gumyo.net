import { assignMatrix } from '@entities/keyboard-studio/pcb/matrix'
import { getKeyboardBoundsU, roundCoordinate } from '@entities/keyboard-studio/kle/geometry'
import { cloneKey, createEmptyLabelSlots, toLabelSlots } from '@entities/keyboard-studio/kle/key'
import type { KleKey } from '@entities/keyboard-studio/kle/types'

export const addMatrixCoordinateLegends = (keys: KleKey[]): KleKey[] => {
    const assignment = assignMatrix(keys)
    return keys.map((key, index) => {
        const cell = assignment.perKey[index]
        if (!cell || cell.row < 0) return key
        const clone = cloneKey(key)
        clone.labels = toLabelSlots(key.labels)
        clone.labels[0] = `${cell.row},${cell.col}`
        return clone
    })
}

export const removeAllLegends = (keys: KleKey[], indices: readonly number[] | null): KleKey[] => {
    const targets = indices === null ? null : new Set(indices)
    return keys.map((key, index) => {
        if (targets !== null && !targets.has(index)) return key
        const clone = cloneKey(key)
        clone.labels = createEmptyLabelSlots()
        clone.textColor = createEmptyLabelSlots()
        clone.textSize = createEmptyLabelSlots()
        return clone
    })
}

const mirrorKey = (key: KleKey, axisValue: number, axis: 'horizontal' | 'vertical') => {
    const clone = cloneKey(key)
    clone.rotationAngle = key.rotationAngle === 0 ? 0 : -key.rotationAngle
    if (axis === 'horizontal') {
        clone.x = roundCoordinate(2 * axisValue - key.x - key.width)
        clone.x2 = roundCoordinate(key.width - key.width2 - key.x2)
        clone.rotationX = roundCoordinate(2 * axisValue - key.rotationX)
        return clone
    }
    clone.y = roundCoordinate(2 * axisValue - key.y - key.height)
    clone.y2 = roundCoordinate(key.height - key.height2 - key.y2)
    clone.rotationY = roundCoordinate(2 * axisValue - key.rotationY)
    return clone
}

export const mirrorKeys = (keys: KleKey[], indices: readonly number[], axis: 'horizontal' | 'vertical'): KleKey[] => {
    const selected = indices.map((index) => keys[index]).filter((key): key is KleKey => key !== undefined)
    if (selected.length === 0) return [...keys]
    const bounds = getKeyboardBoundsU(selected)
    const axisValue = axis === 'horizontal' ? bounds.maxX : bounds.maxY
    const mirrored = selected.map((key) => mirrorKey(key, axisValue, axis))
    return [...keys, ...mirrored]
}

export const moveKeysBy = (keys: KleKey[], indices: readonly number[], deltaX: number, deltaY: number): KleKey[] => {
    const targets = new Set(indices)
    return keys.map((key, index) => {
        if (!targets.has(index)) return key
        const clone = cloneKey(key)
        clone.x = roundCoordinate(key.x + deltaX)
        clone.y = roundCoordinate(key.y + deltaY)
        const hasRotation = key.rotationAngle !== 0 || key.rotationX !== 0 || key.rotationY !== 0
        if (hasRotation) {
            clone.rotationX = roundCoordinate(key.rotationX + deltaX)
            clone.rotationY = roundCoordinate(key.rotationY + deltaY)
        }
        return clone
    })
}
