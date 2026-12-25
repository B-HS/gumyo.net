import type { FC } from 'react'
import { roundCoordinate } from '@entities/keyboard-studio/kle/geometry'
import {
    ENCODER_PIN_DRILL_MM,
    ENCODER_PIN_PAD_DIAMETER_MM,
    SWITCH_CENTER_HOLE_DIAMETER_MM,
    SWITCH_FIXATION_PIN_DIAMETER_MM,
    SWITCH_PIN_DRILL_MM,
    SWITCH_PIN_HOLE_DIAMETER_MM,
    SWITCH_PIN_PAD_DIAMETER_MM,
    SWITCH_SOCKET_PAD_HEIGHT_MM,
    SWITCH_SOCKET_PAD_WIDTH_MM,
} from '@entities/keyboard-studio/pcb/constants'
import type { buildPcbPreview } from '@entities/keyboard-studio/pcb/pcb-preview'
import type { SwitchMount } from '@entities/keyboard-studio/pcb/types'
import { PCB_COLOR } from '@features/keyboard-studio/pcb-drawing/pcb-color.constant'

export type PcbPreviewSwitch = ReturnType<typeof buildPcbPreview>['switches'][number]

export type PcbSwitchProps = { item: PcbPreviewSwitch; mount: SwitchMount }

const HAIRLINE_MM = 0.08
const SOCKET_PAD_RADIUS_MM = 0.3
const SOCKET_PAD_OPACITY = 0.55

export const PcbSwitch: FC<PcbSwitchProps> = ({ item, mount }) => {
    const { center, angle, isEncoder, encoderPads, fixationPins, pinHoles, switchPadOne, switchPadTwo } = item
    const switchPads = [switchPadOne, switchPadTwo]
    const padDiameter = isEncoder ? ENCODER_PIN_PAD_DIAMETER_MM : SWITCH_PIN_PAD_DIAMETER_MM
    const drillDiameter = isEncoder ? ENCODER_PIN_DRILL_MM : SWITCH_PIN_DRILL_MM

    const renderPlatedPads = (pads: readonly { x: number; y: number }[]) =>
        pads.map(({ x, y }, index) => (
            <g key={index}>
                <circle cx={x} cy={y} r={padDiameter / 2} fill='none' stroke={PCB_COLOR.copper} strokeWidth={(padDiameter - drillDiameter) / 2} />
                <circle cx={x} cy={y} r={drillDiameter / 2} fill={PCB_COLOR.drill} stroke={PCB_COLOR.copperEdge} strokeWidth={HAIRLINE_MM} />
            </g>
        ))

    if (isEncoder) return renderPlatedPads(encoderPads)

    return (
        <>
            <circle cx={center.x} cy={center.y} r={SWITCH_CENTER_HOLE_DIAMETER_MM / 2} fill={PCB_COLOR.drill} />
            {fixationPins.map(({ x, y }, index) => (
                <circle key={index} cx={x} cy={y} r={SWITCH_FIXATION_PIN_DIAMETER_MM / 2} fill={PCB_COLOR.drill} />
            ))}
            {mount === 'hotswap' ? (
                <>
                    {pinHoles.map(({ x, y }, index) => (
                        <circle
                            key={index}
                            cx={roundCoordinate(x)}
                            cy={roundCoordinate(y)}
                            r={SWITCH_PIN_HOLE_DIAMETER_MM / 2}
                            fill={PCB_COLOR.drill}
                            stroke={PCB_COLOR.substrateEdge}
                            strokeWidth={HAIRLINE_MM}
                        />
                    ))}
                    {switchPads.map(({ x, y }, index) => (
                        <rect
                            key={index}
                            x={roundCoordinate(x - SWITCH_SOCKET_PAD_WIDTH_MM / 2)}
                            y={roundCoordinate(y - SWITCH_SOCKET_PAD_HEIGHT_MM / 2)}
                            width={SWITCH_SOCKET_PAD_WIDTH_MM}
                            height={SWITCH_SOCKET_PAD_HEIGHT_MM}
                            rx={SOCKET_PAD_RADIUS_MM}
                            fill={PCB_COLOR.copper}
                            fillOpacity={SOCKET_PAD_OPACITY}
                            stroke={PCB_COLOR.copperEdge}
                            strokeWidth={HAIRLINE_MM}
                            transform={`rotate(${roundCoordinate(angle)} ${roundCoordinate(x)} ${roundCoordinate(y)})`}
                        />
                    ))}
                </>
            ) : (
                renderPlatedPads(switchPads)
            )}
        </>
    )
}
