import type { FC } from 'react'
import {
    DIODE_DO35_DRILL_MM,
    DIODE_DO35_PAD_DIAMETER_MM,
    DIODE_PAD_HEIGHT_MM,
    DIODE_PAD_OFFSET_MM,
    DIODE_PAD_WIDTH_MM,
} from '@entities/keyboard-studio/pcb/constants'
import type { DiodeKind } from '@entities/keyboard-studio/pcb/types'
import { PCB_COLOR } from '@features/keyboard-studio/pcb-drawing/pcb-color.constant'
import type { PcbPreviewSwitch } from '@features/keyboard-studio/pcb-drawing/pcb-switch'

export type PcbDiodeProps = { item: PcbPreviewSwitch; kind: DiodeKind }

const PAD_RADIUS_MM = 0.15

export const PcbDiode: FC<PcbDiodeProps> = ({ item: { angle, diodeCenter, diodeRow, diodeJunction }, kind }) => {
    if (kind === 'do-35')
        return [diodeRow, diodeJunction].map(({ x, y }, index) => (
            <g key={index}>
                <circle cx={x} cy={y} r={DIODE_DO35_PAD_DIAMETER_MM / 2} fill={PCB_COLOR.diodePad} />
                <circle cx={x} cy={y} r={DIODE_DO35_DRILL_MM / 2} fill={PCB_COLOR.drill} />
            </g>
        ))

    return (
        <g transform={`translate(${diodeCenter.x} ${diodeCenter.y}) rotate(${angle})`}>
            {[-DIODE_PAD_OFFSET_MM, DIODE_PAD_OFFSET_MM].map((offset) => (
                <rect
                    key={offset}
                    x={offset - DIODE_PAD_WIDTH_MM / 2}
                    y={-DIODE_PAD_HEIGHT_MM / 2}
                    width={DIODE_PAD_WIDTH_MM}
                    height={DIODE_PAD_HEIGHT_MM}
                    rx={PAD_RADIUS_MM}
                    fill={PCB_COLOR.diodePad}
                />
            ))}
        </g>
    )
}
