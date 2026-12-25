import { describe, expect, test } from 'bun:test'
import {
    DIODE_DO35_FOOTPRINT,
    ENCODER_EC11_FOOTPRINT,
    SOLDER_SWITCH_FOOTPRINTS,
    STABILIZER_2U_FOOTPRINT,
    SWITCH_FOOTPRINTS,
} from '@entities/keyboard-studio/pcb/footprint-data'
import { parensAreBalanced } from '@tests/support/keyboard-studio/s-expression'

const SELECTION_SIZE_LABELS = ['1.00u', '1.25u', '1.50u', '1.75u', '2.00u', '2.25u', '2.50u', '2.75u', '3.00u']
const VERTICAL_SIZE_LABELS = ['2.00u', '2.25u', '2.50u', '2.75u', '3.00u']
const RECORDS = [SWITCH_FOOTPRINTS, SOLDER_SWITCH_FOOTPRINTS]
const FIXED_FOOTPRINTS = [DIODE_DO35_FOOTPRINT, ENCODER_EC11_FOOTPRINT, STABILIZER_2U_FOOTPRINT]

const countMatches = (source: string, pattern: RegExp) => [...source.matchAll(pattern)].length

const readKeyOutline = (source: string) =>
    [...source.matchAll(/\(fp_line\s*\(start (\S+) (\S+)\)\s*\(end (\S+) (\S+)\)[^"]*\(layer "Dwgs\.User"\)/g)].map((match) =>
        match.slice(1).map((value) => Math.abs(Number(value))),
    )

describe('switch footprint records', () => {
    test('both records hold exactly the sizes the layout can choose', () => {
        const expected = [...SELECTION_SIZE_LABELS, ...VERTICAL_SIZE_LABELS.map((label) => `${label}_90deg`)].sort()
        for (const record of RECORDS) expect(Object.keys(record).sort()).toEqual(expected)
    })

    test('every hotswap footprint has two socket pads and no plated switch pins', () => {
        for (const [key, source] of Object.entries(SWITCH_FOOTPRINTS)) {
            expect(source).toStartWith(`(footprint "SW_Cherry_MX_PCB_${key}"`)
            expect(countMatches(source, /\(pad "[12]" smd /g)).toBe(2)
            expect(countMatches(source, / thru_hole /g)).toBe(0)
        }
    })

    test('hotswap key outlines follow the key size', () => {
        expect(readKeyOutline(SWITCH_FOOTPRINTS['1.25u'])).toEqual(Array(4).fill([11.90625, 9.525, 11.90625, 9.525]))
        expect(readKeyOutline(SWITCH_FOOTPRINTS['2.00u_90deg'])).toEqual(Array(4).fill([9.525, 19.05, 9.525, 19.05]))
    })

    test('every solder footprint keeps only its own three mechanical holes', () => {
        for (const source of Object.values(SOLDER_SWITCH_FOOTPRINTS)) {
            expect(countMatches(source, /np_thru_hole/g)).toBe(3)
            expect(countMatches(source, /\(pad "[12]" thru_hole /g)).toBe(2)
        }
    })

    test('no footprint carries markers newer than the board format', () => {
        for (const source of [...RECORDS.flatMap((record) => Object.values(record)), ...FIXED_FOOTPRINTS]) {
            expect(source).not.toMatch(/\((version|generator|generator_version|embedded_fonts|duplicate_pad_numbers_are_jumpers)\s/)
        }
    })

    test('every footprint value is a balanced footprint node', () => {
        for (const record of [SWITCH_FOOTPRINTS, SOLDER_SWITCH_FOOTPRINTS]) {
            for (const source of Object.values(record)) {
                expect(source.startsWith('(footprint "')).toBe(true)
                expect(parensAreBalanced(source)).toBe(true)
            }
        }
    })
})

describe('fixed component footprints', () => {
    const fixed: [string, string, string][] = [
        ['DO-35 diode', DIODE_DO35_FOOTPRINT, 'D_DO-35_SOD27_P7.62mm_Horizontal'],
        ['EC11 encoder', ENCODER_EC11_FOOTPRINT, 'RotaryEncoder_Alps_EC11E-Switch_Vertical_H20mm'],
        ['2u stabilizer', STABILIZER_2U_FOOTPRINT, 'Stabilizer_Cherry_MX_2.00u'],
    ]

    for (const [name, source, footprintName] of fixed) {
        test(`the ${name} footprint is balanced and carries its expected name`, () => {
            expect(source.startsWith(`(footprint "${footprintName}"`)).toBe(true)
            expect(parensAreBalanced(source)).toBe(true)
        })
    }
})

test('the encoder shaft sits on the footprint origin', () => {
    const centers = [...ENCODER_EC11_FOOTPRINT.matchAll(/\(fp_circle\s*\(center (\S+) (\S+)\)/g)].map((match) => [match[1], match[2]])
    expect(centers).toEqual([
        ['0', '0'],
        ['0', '0'],
    ])
})
