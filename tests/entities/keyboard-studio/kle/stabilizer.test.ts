import { describe, expect, test } from 'bun:test'
import { ROTARY_ENCODER_SM } from '@entities/keyboard-studio/kle/encoder'
import { getKeyCenterMm } from '@entities/keyboard-studio/kle/geometry'
import { getStabilizer } from '@entities/keyboard-studio/kle/stabilizer'
import { buildKeyboardSummary } from '@entities/keyboard-studio/kle/summary'
import { computePcbLayout } from '@entities/keyboard-studio/pcb/layout'
import { DEFAULT_PCB_OPTIONS } from '@entities/keyboard-studio/pcb/types'
import { buildPlate } from '@entities/keyboard-studio/plate/generate'
import { DEFAULT_PLATE_OPTIONS } from '@entities/keyboard-studio/plate/types'
import { makeKey, makeKeyboard } from '@tests/support/keyboard-studio/keyboard'

describe('getStabilizer', () => {
    test.each([
        [2, 2, 11.938],
        [2.75, 2, 11.938],
        [3, 3, 19.05],
        [3.5, 3, 19.05],
        [4, 4, 28.575],
        [5, 4, 28.575],
        [5.5, 4, 28.575],
        [6, 6, 47.625],
        [6.25, 6.25, 50],
        [6.5, 6.5, 52.38],
        [6.75, 6.5, 52.38],
        [7, 7, 57.15],
        [7.5, 7, 57.15],
        [8, 8, 66.675],
        [10, 8, 66.675],
    ])('a %du key takes the largest size that fits', (width, sizeU, spacingMm) => {
        expect(getStabilizer(makeKey({ width }))).toEqual({ sizeU, spacingMm, isVertical: false })
        expect(getStabilizer(makeKey({ height: width }))).toEqual({ sizeU, spacingMm, isVertical: true })
    })

    test('prefers the width when both sides are long enough', () => {
        expect(getStabilizer(makeKey({ width: 2, height: 3 }))).toEqual({ sizeU: 2, spacingMm: 11.938, isVertical: false })
    })

    test('returns null below 2u and for encoders', () => {
        expect(getStabilizer(makeKey({ width: 1.75, height: 1.5 }))).toBeNull()
        expect(getStabilizer(makeKey({ width: 2, sm: ROTARY_ENCODER_SM }))).toBeNull()
    })

    test.each([3.5, 5, 5.5, 6.75, 7.5])('the board, plate and summary agree on a %du key', (width) => {
        const key = makeKey({ width, width2: width })
        const keyboard = makeKeyboard([key])
        const [stabilizer] = computePcbLayout(keyboard, DEFAULT_PCB_OPTIONS).stabilizers
        const slot = buildPlate(keyboard.keys, DEFAULT_PLATE_OPTIONS).holes[2]
        const slotCenterX = slot.reduce((sum, point) => sum + point.x, 0) / slot.length
        const [summary] = buildKeyboardSummary(keyboard).stabilizers

        expect(slotCenterX - getKeyCenterMm(key).x).toBeCloseTo(stabilizer.offset, 6)
        expect(stabilizer.sizeLabel).toBe(`${summary.sizeU.toFixed(2)}u`)
    })
})
