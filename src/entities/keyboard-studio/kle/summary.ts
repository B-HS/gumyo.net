import { isEncoderKey } from '@entities/keyboard-studio/kle/encoder'
import { getKeyboardBoundsU, KEY_UNIT_MM } from '@entities/keyboard-studio/kle/geometry'
import { getStabilizer } from '@entities/keyboard-studio/kle/stabilizer'
import { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { assignMatrix } from '@entities/keyboard-studio/pcb/matrix'
import { orderPhysicalKeys } from '@entities/keyboard-studio/pcb/netlist'
import { getUsableKeys } from '@entities/keyboard-studio/plate/generate'

const roundUnit = (value: number) => Number(value.toFixed(3))

export const buildKeyboardSummary = (keyboard: KleKeyboard) => {
    const usableKeys = getUsableKeys(keyboard.keys)
    const switches = usableKeys.filter((key) => !isEncoderKey(key))
    const encoders = usableKeys.filter((key) => isEncoderKey(key))

    const keycapCounts = new Map<string, { widthU: number; heightU: number; count: number }>()
    for (const key of switches) {
        const widthU = roundUnit(key.width)
        const heightU = roundUnit(key.height)
        const id = `${widthU}x${heightU}`
        const existing = keycapCounts.get(id)
        if (existing) existing.count++
        else keycapCounts.set(id, { widthU, heightU, count: 1 })
    }
    const keycaps = Array.from(keycapCounts.values()).sort((left, right) => left.widthU - right.widthU || left.heightU - right.heightU)

    const stabilizerCounts = new Map<number, number>()
    for (const key of switches) {
        const stabilizer = getStabilizer(key)
        if (!stabilizer) continue
        stabilizerCounts.set(stabilizer.sizeU, (stabilizerCounts.get(stabilizer.sizeU) ?? 0) + 1)
    }
    const stabilizers = Array.from(stabilizerCounts.entries())
        .map(([sizeU, count]) => ({ sizeU, label: `${sizeU}u`, count }))
        .sort((left, right) => left.sizeU - right.sizeU)

    const matrix = assignMatrix(keyboard.keys)
    const diodeCount = orderPhysicalKeys(matrix).length
    const bounds = getKeyboardBoundsU(usableKeys)

    return {
        totalKeys: keyboard.keys.length,
        switchCount: switches.length,
        encoderCount: encoders.length,
        diodeCount,
        keycaps,
        stabilizers,
        widthU: roundUnit(bounds.width),
        heightU: roundUnit(bounds.height),
        widthMm: roundUnit(bounds.width * KEY_UNIT_MM),
        heightMm: roundUnit(bounds.height * KEY_UNIT_MM),
        rows: matrix.rows,
        cols: matrix.cols,
    }
}

export type KeyboardSummary = ReturnType<typeof buildKeyboardSummary>

export const renderKeyboardSummaryText = (summary: KeyboardSummary) => {
    const lines = [
        'Keyboard build summary',
        '======================',
        '',
        `Total keys: ${summary.totalKeys}`,
        `Switches: ${summary.switchCount}`,
        `Rotary encoders: ${summary.encoderCount}`,
        `Diodes: ${summary.diodeCount}`,
        `Matrix: ${summary.rows} x ${summary.cols}`,
        `Layout size: ${summary.widthU.toFixed(2)} x ${summary.heightU.toFixed(2)} u (${summary.widthMm.toFixed(1)} x ${summary.heightMm.toFixed(1)} mm)`,
        '',
        'Keycap inventory',
        '----------------',
    ]
    if (summary.keycaps.length === 0) lines.push('None')
    else for (const cap of summary.keycaps) lines.push(`${cap.widthU}u x ${cap.heightU}u: ${cap.count}`)
    lines.push('', 'Stabilizers', '-----------')
    if (summary.stabilizers.length === 0) lines.push('None')
    else for (const stab of summary.stabilizers) lines.push(`${stab.label}: ${stab.count}`)
    lines.push('')
    return lines.join('\n')
}
