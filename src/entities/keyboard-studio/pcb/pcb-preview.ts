import { isEncoderKey } from '@entities/keyboard-studio/kle/encoder'
import { getKeyCenterMm, Point, rotatePoint, roundCoordinate } from '@entities/keyboard-studio/kle/geometry'
import { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import {
    DIODE_DO35_HALF_SPAN_MM,
    DIODE_DO35_PAD_DIAMETER_MM,
    DIODE_DO35_PAD_PITCH_MM,
    DIODE_PAD_HEIGHT_MM,
    DIODE_PAD_OFFSET_MM,
    DIODE_PAD_WIDTH_MM,
    ENCODER_PAD_A_POSITION_MM,
    ENCODER_PAD_B_POSITION_MM,
    ENCODER_PAD_C_POSITION_MM,
    ENCODER_PIN_PAD_DIAMETER_MM,
    ENCODER_SWITCH_PAD_ONE_POSITION_MM,
    ENCODER_SWITCH_PAD_TWO_POSITION_MM,
    MATRIX_LABEL_OFFSET_MM,
    STAB_POST_DIAMETER_MM,
    STAB_WIRE_DIAMETER_MM,
    SWITCH_CENTER_HOLE_DIAMETER_MM,
    SWITCH_FIXATION_PIN_DIAMETER_MM,
    SWITCH_FIXATION_PIN_OFFSET_MM,
    SWITCH_PIN_HOLE_DIAMETER_MM,
    SWITCH_PIN_ONE_POSITION_MM,
    SWITCH_PIN_PAD_DIAMETER_MM,
    SWITCH_PIN_TWO_POSITION_MM,
    SWITCH_SOCKET_PAD_HEIGHT_MM,
    SWITCH_SOCKET_PAD_ONE_POSITION_MM,
    SWITCH_SOCKET_PAD_TWO_POSITION_MM,
    SWITCH_SOCKET_PAD_WIDTH_MM,
} from '@entities/keyboard-studio/pcb/constants'
import { computePcbLayout } from '@entities/keyboard-studio/pcb/layout'
import { PcbOptions } from '@entities/keyboard-studio/pcb/types'

const VIEW_PADDING_MM = 5
const SUBSTRATE_PADDING_MM = 2
const ORIGIN = { x: 0, y: 0 }

const rotatedWorldPoint = (base: Point, offset: Point, angleDeg: number) => {
    const rotated = rotatePoint(offset, ORIGIN, angleDeg)
    return { x: base.x + rotated.x, y: base.y + rotated.y }
}

const buildNearestNeighborChain = (points: Point[]) => {
    if (points.length < 2) return []
    const ordered = points
        .map((point, index) => ({ ...point, index }))
        .sort((left, right) => left.x - right.x || left.y - right.y || left.index - right.index)
    const pending = ordered.slice(1)
    const segments: { x1: number; y1: number; x2: number; y2: number }[] = []
    let current = ordered[0]
    while (pending.length > 0) {
        let bestIndex = 0
        let bestDistance = Number.POSITIVE_INFINITY
        for (let candidate = 0; candidate < pending.length; candidate++) {
            const deltaX = pending[candidate].x - current.x
            const deltaY = pending[candidate].y - current.y
            const distance = deltaX * deltaX + deltaY * deltaY
            if (distance < bestDistance) {
                bestDistance = distance
                bestIndex = candidate
            }
        }
        const next = pending.splice(bestIndex, 1)[0]
        segments.push({ x1: current.x, y1: current.y, x2: next.x, y2: next.y })
        current = next
    }
    return segments
}

const buildSortedChain = (points: Point[], compare: (left: Point, right: Point) => number) => {
    if (points.length < 2) return []
    const ordered = [...points].sort(compare)
    const segments: { x1: number; y1: number; x2: number; y2: number }[] = []
    for (let index = 1; index < ordered.length; index++) {
        segments.push({ x1: ordered[index - 1].x, y1: ordered[index - 1].y, x2: ordered[index].x, y2: ordered[index].y })
    }
    return segments
}

export const buildPcbPreview = (keyboard: KleKeyboard, options: PcbOptions) => {
    const layout = computePcbLayout(keyboard, options)
    const { matrix, netlist, order, board } = layout

    const switches = order.map((keyIndex, ordinal) => {
        const key = keyboard.keys[keyIndex]
        const center = getKeyCenterMm(key)
        const angle = key.rotationAngle + options.switchRotation + key.switchRotation
        const net = netlist.switchNets[ordinal]
        const encoderNet = netlist.encoderNets[ordinal]
        const isEncoder = isEncoderKey(key)
        const cell = matrix.perKey[keyIndex]
        const encoderPads =
            isEncoder && encoderNet
                ? [
                      { ...rotatedWorldPoint(center, ENCODER_PAD_A_POSITION_MM, angle), net: encoderNet.aNet },
                      { ...rotatedWorldPoint(center, ENCODER_PAD_B_POSITION_MM, angle), net: encoderNet.bNet },
                      { ...rotatedWorldPoint(center, ENCODER_PAD_C_POSITION_MM, angle), net: encoderNet.gndNet },
                      { ...rotatedWorldPoint(center, ENCODER_SWITCH_PAD_ONE_POSITION_MM, angle), net: net.colNet },
                      { ...rotatedWorldPoint(center, ENCODER_SWITCH_PAD_TWO_POSITION_MM, angle), net: net.junctionNet },
                  ]
                : []
        const diodeCenter = rotatedWorldPoint(center, { x: options.diodeOffsetXMm, y: options.diodeOffsetYMm }, angle)
        const do35Origin = rotatedWorldPoint(center, { x: options.diodeOffsetXMm - DIODE_DO35_HALF_SPAN_MM, y: options.diodeOffsetYMm }, angle)
        const diodeRow = options.diode === 'do-35' ? do35Origin : rotatedWorldPoint(diodeCenter, { x: -DIODE_PAD_OFFSET_MM, y: 0 }, angle)
        const diodeJunction =
            options.diode === 'do-35'
                ? rotatedWorldPoint(do35Origin, { x: DIODE_DO35_PAD_PITCH_MM, y: 0 }, angle)
                : rotatedWorldPoint(diodeCenter, { x: DIODE_PAD_OFFSET_MM, y: 0 }, angle)
        const isHotswap = options.switchMount === 'hotswap'
        const switchPadOnePosition = isHotswap ? SWITCH_SOCKET_PAD_ONE_POSITION_MM : SWITCH_PIN_ONE_POSITION_MM
        const switchPadTwoPosition = isHotswap ? SWITCH_SOCKET_PAD_TWO_POSITION_MM : SWITCH_PIN_TWO_POSITION_MM
        return {
            reference: `SW${ordinal + 1}`,
            diodeReference: `D${ordinal + 1}`,
            matrixLabel: `${cell.row},${cell.col}`,
            isEncoder,
            encoderPads,
            center,
            angle,
            fixationPins: [
                rotatedWorldPoint(center, { x: -SWITCH_FIXATION_PIN_OFFSET_MM, y: 0 }, angle),
                rotatedWorldPoint(center, { x: SWITCH_FIXATION_PIN_OFFSET_MM, y: 0 }, angle),
            ],
            pinHoles: [rotatedWorldPoint(center, SWITCH_PIN_ONE_POSITION_MM, angle), rotatedWorldPoint(center, SWITCH_PIN_TWO_POSITION_MM, angle)],
            switchPadOne: { ...rotatedWorldPoint(center, switchPadOnePosition, angle), net: net.colNet },
            switchPadTwo: { ...rotatedWorldPoint(center, switchPadTwoPosition, angle), net: net.junctionNet },
            diodeCenter,
            diodeRow: { ...diodeRow, net: net.rowNet },
            diodeJunction: { ...diodeJunction, net: net.junctionNet },
        }
    })

    const netPoints = new Map<number, Point[]>()
    const collectPoint = (net: number, point: Point) => {
        if (net <= 0) return
        const bucket = netPoints.get(net)
        if (bucket) bucket.push({ x: point.x, y: point.y })
        else netPoints.set(net, [{ x: point.x, y: point.y }])
    }
    for (const item of switches) {
        if (item.isEncoder) {
            for (const pad of item.encoderPads) collectPoint(pad.net, pad)
        } else {
            collectPoint(item.switchPadOne.net, item.switchPadOne)
            collectPoint(item.switchPadTwo.net, item.switchPadTwo)
        }
        collectPoint(item.diodeRow.net, item.diodeRow)
        collectPoint(item.diodeJunction.net, item.diodeJunction)
    }

    const ratsnestSegments = Array.from(netPoints.entries()).flatMap(([net, points]) => {
        const netName = netlist.nets[net] ?? ''
        if (netName.startsWith('ROW')) return buildSortedChain(points, (left, right) => left.x - right.x || left.y - right.y)
        if (netName.startsWith('COL')) return buildSortedChain(points, (left, right) => left.y - right.y || left.x - right.x)
        return buildNearestNeighborChain(points)
    })

    let minX = board.left
    let minY = board.top
    let maxX = board.right
    let maxY = board.bottom
    const includeCircle = (cx: number, cy: number, radius: number) => {
        if (cx - radius < minX) minX = cx - radius
        if (cy - radius < minY) minY = cy - radius
        if (cx + radius > maxX) maxX = cx + radius
        if (cy + radius > maxY) maxY = cy + radius
    }
    const includePoint = (x: number, y: number) => includeCircle(x, y, 0)
    const includeRotatedRect = (cx: number, cy: number, halfWidth: number, halfHeight: number, angleDeg: number) => {
        for (const corner of [
            { x: -halfWidth, y: -halfHeight },
            { x: halfWidth, y: -halfHeight },
            { x: halfWidth, y: halfHeight },
            { x: -halfWidth, y: halfHeight },
        ]) {
            const world = rotatedWorldPoint({ x: cx, y: cy }, corner, angleDeg)
            includePoint(world.x, world.y)
        }
    }
    for (const item of switches) {
        if (item.isEncoder) {
            for (const pad of item.encoderPads) includeCircle(pad.x, pad.y, ENCODER_PIN_PAD_DIAMETER_MM / 2)
        } else {
            includeCircle(item.center.x, item.center.y, SWITCH_CENTER_HOLE_DIAMETER_MM / 2)
            for (const pin of item.fixationPins) includeCircle(pin.x, pin.y, SWITCH_FIXATION_PIN_DIAMETER_MM / 2)
            if (options.switchMount === 'hotswap') {
                for (const hole of item.pinHoles) includeCircle(hole.x, hole.y, SWITCH_PIN_HOLE_DIAMETER_MM / 2)
                for (const pad of [item.switchPadOne, item.switchPadTwo])
                    includeRotatedRect(pad.x, pad.y, SWITCH_SOCKET_PAD_WIDTH_MM / 2, SWITCH_SOCKET_PAD_HEIGHT_MM / 2, item.angle)
            } else {
                includeCircle(item.switchPadOne.x, item.switchPadOne.y, SWITCH_PIN_PAD_DIAMETER_MM / 2)
                includeCircle(item.switchPadTwo.x, item.switchPadTwo.y, SWITCH_PIN_PAD_DIAMETER_MM / 2)
            }
        }
        if (options.diode === 'do-35') {
            includeCircle(item.diodeRow.x, item.diodeRow.y, DIODE_DO35_PAD_DIAMETER_MM / 2)
            includeCircle(item.diodeJunction.x, item.diodeJunction.y, DIODE_DO35_PAD_DIAMETER_MM / 2)
        } else {
            includeRotatedRect(
                item.diodeCenter.x,
                item.diodeCenter.y,
                DIODE_PAD_OFFSET_MM + DIODE_PAD_WIDTH_MM / 2,
                DIODE_PAD_HEIGHT_MM / 2,
                item.angle,
            )
        }
        includePoint(item.center.x, item.center.y)
        includePoint(item.diodeCenter.x, item.diodeCenter.y)
        includePoint(item.center.x, item.center.y - MATRIX_LABEL_OFFSET_MM)
    }
    for (const stab of layout.stabilizers) {
        stab.holes.forEach((hole, index) => includeCircle(hole.x, hole.y, (index % 2 === 0 ? STAB_POST_DIAMETER_MM : STAB_WIRE_DIAMETER_MM) / 2))
    }

    const substrate = {
        left: minX - SUBSTRATE_PADDING_MM,
        top: minY - SUBSTRATE_PADDING_MM,
        right: maxX + SUBSTRATE_PADDING_MM,
        bottom: maxY + SUBSTRATE_PADDING_MM,
    }
    const width = substrate.right - substrate.left
    const height = substrate.bottom - substrate.top
    const viewBox = [substrate.left - VIEW_PADDING_MM, substrate.top - VIEW_PADDING_MM, width + VIEW_PADDING_MM * 2, height + VIEW_PADDING_MM * 2]
        .map(roundCoordinate)
        .join(' ')

    return { layout, switches, ratsnestSegments, substrate, width, height, viewBox }
}
