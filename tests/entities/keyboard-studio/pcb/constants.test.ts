import { describe, expect, test } from 'bun:test'
import {
    DIODE_DO35_DRILL_MM,
    DIODE_DO35_HALF_SPAN_MM,
    DIODE_DO35_PAD_DIAMETER_MM,
    DIODE_DO35_PAD_PITCH_MM,
    ENCODER_PAD_A_POSITION_MM,
    ENCODER_PAD_B_POSITION_MM,
    ENCODER_PAD_C_POSITION_MM,
    ENCODER_SWITCH_PAD_ONE_POSITION_MM,
    ENCODER_SWITCH_PAD_TWO_POSITION_MM,
    STAB_HOLE_BOTTOM_Y_MM,
    STAB_HOLE_TOP_Y_MM,
    SWITCH_PIN_DRILL_MM,
    SWITCH_PIN_PAD_DIAMETER_MM,
} from '@entities/keyboard-studio/pcb/constants'
import { ENCODER_EC11_FOOTPRINT } from '@entities/keyboard-studio/pcb/footprint-data'

describe('pcb constant relationships', () => {
    test('the DO-35 half span is exactly half the pad pitch', () => {
        expect(DIODE_DO35_HALF_SPAN_MM * 2).toBeCloseTo(DIODE_DO35_PAD_PITCH_MM, 6)
    })

    test('every through-hole drill is smaller than its annular pad', () => {
        expect(SWITCH_PIN_DRILL_MM).toBeLessThan(SWITCH_PIN_PAD_DIAMETER_MM)
        expect(DIODE_DO35_DRILL_MM).toBeLessThan(DIODE_DO35_PAD_DIAMETER_MM)
    })

    test('the stabilizer wire slot spans from a negative top to a positive bottom', () => {
        expect(STAB_HOLE_TOP_Y_MM).toBeLessThan(0)
        expect(STAB_HOLE_BOTTOM_Y_MM).toBeGreaterThan(0)
        expect(STAB_HOLE_TOP_Y_MM).toBeLessThan(STAB_HOLE_BOTTOM_Y_MM)
    })
})

describe('encoder pad positions', () => {
    test('are measured from the shaft center of the vendored footprint', () => {
        const shaft = /\(fp_circle\s*\(center (-?[\d.]+) (-?[\d.]+)\)/.exec(ENCODER_EC11_FOOTPRINT)
        const readOffset = (name: string) => {
            const pad = new RegExp(`\\(pad "${name}"[^(]*\\(at (-?[\\d.]+) (-?[\\d.]+)`).exec(ENCODER_EC11_FOOTPRINT)
            return { x: Number(pad?.[1]) - Number(shaft?.[1]), y: Number(pad?.[2]) - Number(shaft?.[2]) }
        }

        expect(ENCODER_PAD_A_POSITION_MM).toEqual(readOffset('A'))
        expect(ENCODER_PAD_B_POSITION_MM).toEqual(readOffset('B'))
        expect(ENCODER_PAD_C_POSITION_MM).toEqual(readOffset('C'))
        expect(ENCODER_SWITCH_PAD_ONE_POSITION_MM).toEqual(readOffset('S1'))
        expect(ENCODER_SWITCH_PAD_TWO_POSITION_MM).toEqual(readOffset('S2'))
    })
})
