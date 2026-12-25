import { isEncoderKey } from '@entities/keyboard-studio/kle/encoder'
import { getKeyboardBoundsU, getKeyCenterMm, KEY_UNIT_MM, rotatePoint } from '@entities/keyboard-studio/kle/geometry'
import { getStabilizer } from '@entities/keyboard-studio/kle/stabilizer'
import { KleKey, KleKeyboard } from '@entities/keyboard-studio/kle/types'
import {
    DIODE_DO35_HALF_SPAN_MM,
    DIODE_DO35_PAD_PITCH_MM,
    STAB_BASE_OFFSET_MM,
    STAB_HOLE_BOTTOM_Y_MM,
    STAB_HOLE_TOP_Y_MM,
} from '@entities/keyboard-studio/pcb/constants'
import { assignMatrix } from '@entities/keyboard-studio/pcb/matrix'
import { buildNetlist, orderPhysicalKeys } from '@entities/keyboard-studio/pcb/netlist'
import { PcbOptions } from '@entities/keyboard-studio/pcb/types'

const ORIGIN = { x: 0, y: 0 }
const SIZE_EPSILON = 0.001
const SWITCH_SELECTION_SIZES = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3]
const HTML_TAG_PATTERN = /<[^>]*>/g

const sizeLabel = (size: number) => `${size.toFixed(2)}u`

const worldOffset = (base: { x: number; y: number }, offset: { x: number; y: number }, angleDeg: number) => {
    const rotated = rotatePoint(offset, ORIGIN, angleDeg)
    return { x: base.x + rotated.x, y: base.y + rotated.y }
}

const keyEffectiveSize = (key: KleKey) => {
    if (key.height >= 2 && key.width < 2) return { size: key.height, vertical: true }
    return { size: key.width, vertical: false }
}

const selectSwitchSize = (effectiveSize: number) => {
    let chosen = SWITCH_SELECTION_SIZES[0]
    for (const candidate of SWITCH_SELECTION_SIZES) {
        if (candidate <= effectiveSize + SIZE_EPSILON) chosen = candidate
    }
    return chosen
}

const switchFootprintKey = (key: KleKey) => {
    const { size, vertical } = keyEffectiveSize(key)
    return `${sizeLabel(selectSwitchSize(size))}${vertical ? '_90deg' : ''}`
}

const deriveSwitchValue = (key: KleKey) => {
    const primaryLegend = key.labels[0] ?? ''
    const stripped = primaryLegend.replace(HTML_TAG_PATTERN, '').replace(/\s+/g, ' ').trim()
    return stripped.length > 0 ? stripped : 'SW'
}

const buildStabHoles = (center: { x: number; y: number }, angleDeg: number, offset: number) =>
    [
        { x: -offset, y: STAB_HOLE_TOP_Y_MM },
        { x: -offset, y: STAB_HOLE_BOTTOM_Y_MM },
        { x: offset, y: STAB_HOLE_TOP_Y_MM },
        { x: offset, y: STAB_HOLE_BOTTOM_Y_MM },
    ].map((local) => worldOffset(center, local, angleDeg))

export const computePcbLayout = (keyboard: KleKeyboard, options: PcbOptions) => {
    const matrix = assignMatrix(keyboard.keys)
    const encoderFlags = keyboard.keys.map((key) => isEncoderKey(key))
    const netlist = buildNetlist(matrix, encoderFlags)
    const order = orderPhysicalKeys(matrix)
    const physicalKeys = order.map((keyIndex) => keyboard.keys[keyIndex])

    const bounds = getKeyboardBoundsU(physicalKeys)

    const board = {
        left: bounds.minX * KEY_UNIT_MM,
        top: bounds.minY * KEY_UNIT_MM,
        right: bounds.maxX * KEY_UNIT_MM,
        bottom: bounds.maxY * KEY_UNIT_MM,
    }

    const switches = order.map((keyIndex, ordinal) => {
        const key = keyboard.keys[keyIndex]
        const center = getKeyCenterMm(key)
        const switchNet = netlist.switchNets[ordinal]
        const switchAngle = key.rotationAngle + options.switchRotation + key.switchRotation
        return {
            keyIndex,
            reference: `SW${ordinal + 1}`,
            value: deriveSwitchValue(key),
            footprintKey: switchFootprintKey(key),
            isEncoder: encoderFlags[keyIndex],
            center,
            angle: -switchAngle,
            colNet: switchNet.colNet,
            junctionNet: switchNet.junctionNet,
            rowNet: switchNet.rowNet,
        }
    })

    const diodes = order.map((keyIndex, ordinal) => {
        const key = keyboard.keys[keyIndex]
        const center = getKeyCenterMm(key)
        const switchNet = netlist.switchNets[ordinal]
        const switchAngle = key.rotationAngle + options.switchRotation + key.switchRotation
        const diodeCenter = worldOffset(center, { x: options.diodeOffsetXMm, y: options.diodeOffsetYMm }, switchAngle)
        const origin = worldOffset(center, { x: options.diodeOffsetXMm - DIODE_DO35_HALF_SPAN_MM, y: options.diodeOffsetYMm }, switchAngle)
        return {
            reference: `D${ordinal + 1}`,
            center: diodeCenter,
            origin,
            angle: -switchAngle,
            rowNet: switchNet.rowNet,
            junctionNet: switchNet.junctionNet,
            pads: [
                { name: '1', x: 0, y: 0, net: switchNet.rowNet },
                { name: '2', x: DIODE_DO35_PAD_PITCH_MM, y: 0, net: switchNet.junctionNet },
            ],
        }
    })

    const stabilizers = options.stabFootprints
        ? order.flatMap((keyIndex) => {
              const key = keyboard.keys[keyIndex]
              const stabilizer = getStabilizer(key)
              if (!stabilizer) return []
              const { sizeU, spacingMm, isVertical } = stabilizer
              const center = getKeyCenterMm(key)
              const angle = -key.rotationAngle - key.stabRotation + (isVertical ? 90 : 0)
              return [
                  {
                      center,
                      angle,
                      offset: spacingMm,
                      base: spacingMm === STAB_BASE_OFFSET_MM,
                      sizeLabel: sizeLabel(sizeU),
                      holes: buildStabHoles(center, -angle, spacingMm),
                  },
              ]
          })
        : []

    return {
        matrix,
        netlist,
        order,
        physicalKeys,
        board,
        switches,
        diodes,
        stabilizers,
    }
}
