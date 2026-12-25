import type { FC } from 'react'
import { roundCoordinate } from '@entities/keyboard-studio/kle/geometry'
import { MATRIX_LABEL_OFFSET_MM, STAB_POST_DIAMETER_MM, STAB_WIRE_DIAMETER_MM } from '@entities/keyboard-studio/pcb/constants'
import type { buildPcbPreview } from '@entities/keyboard-studio/pcb/pcb-preview'
import type { DiodeKind, SwitchMount } from '@entities/keyboard-studio/pcb/types'
import { PCB_COLOR } from '@features/keyboard-studio/pcb-drawing/pcb-color.constant'
import { PcbDiode } from '@features/keyboard-studio/pcb-drawing/pcb-diode'
import { PcbSwitch } from '@features/keyboard-studio/pcb-drawing/pcb-switch'

export type PcbLayers = { hasRatsnest: boolean; hasReferences: boolean; hasMatrix: boolean }

export type PcbDrawingProps = {
    preview: ReturnType<typeof buildPcbPreview>
    switchMount: SwitchMount
    diode: DiodeKind
    layers: PcbLayers
}

const BOARD_CORNER_RADIUS_MM = 3
const BOARD_EDGE_MM = 0.4
const RATSNEST_WIDTH_MM = 0.18
const RATSNEST_DASH_MM = '0.8 0.6'
const RATSNEST_OPACITY = 0.65
const STAB_EDGE_MM = 0.08
const SWITCH_REFERENCE_FONT_MM = 2
const DIODE_REFERENCE_FONT_MM = 1.4
const DIODE_REFERENCE_OPACITY = 0.75
const MATRIX_LABEL_FONT_MM = 1.6
const CENTERED_TEXT = { textAnchor: 'middle', dominantBaseline: 'central' } as const

export const PcbDrawing: FC<PcbDrawingProps> = ({ preview, switchMount, diode, layers }) => {
    const { layout, switches, ratsnestSegments, substrate, width, height, viewBox } = preview

    return (
        <div data-slot='pcb-drawing' className='min-h-80 min-w-0 flex-1 overflow-hidden bg-sidebar p-4'>
            <svg viewBox={viewBox} className='size-full' role='img' aria-label='PCB preview'>
                <rect
                    x={roundCoordinate(substrate.left)}
                    y={roundCoordinate(substrate.top)}
                    width={roundCoordinate(width)}
                    height={roundCoordinate(height)}
                    rx={BOARD_CORNER_RADIUS_MM}
                    fill={PCB_COLOR.substrate}
                    stroke={PCB_COLOR.substrateEdge}
                    strokeWidth={BOARD_EDGE_MM}
                />
                {layers.hasRatsnest
                    ? ratsnestSegments.map((segment, index) => (
                          <line
                              key={index}
                              {...segment}
                              stroke={PCB_COLOR.ratsnest}
                              strokeWidth={RATSNEST_WIDTH_MM}
                              strokeDasharray={RATSNEST_DASH_MM}
                              strokeOpacity={RATSNEST_OPACITY}
                          />
                      ))
                    : null}
                {layout.stabilizers.map(({ holes }, stabilizerIndex) =>
                    holes.map(({ x, y }, holeIndex) => (
                        <circle
                            key={`${stabilizerIndex}-${holeIndex}`}
                            cx={x}
                            cy={y}
                            r={(holeIndex % 2 === 0 ? STAB_POST_DIAMETER_MM : STAB_WIRE_DIAMETER_MM) / 2}
                            fill={PCB_COLOR.drill}
                            stroke={PCB_COLOR.copperEdge}
                            strokeWidth={STAB_EDGE_MM}
                        />
                    )),
                )}
                {switches.map((item) => (
                    <g key={item.reference}>
                        <PcbSwitch item={item} mount={switchMount} />
                        <PcbDiode item={item} kind={diode} />
                        {layers.hasReferences ? (
                            <>
                                <text
                                    {...CENTERED_TEXT}
                                    x={item.center.x}
                                    y={item.center.y}
                                    fill={PCB_COLOR.silkscreen}
                                    fontSize={SWITCH_REFERENCE_FONT_MM}>
                                    {item.reference}
                                </text>
                                <text
                                    {...CENTERED_TEXT}
                                    x={item.diodeCenter.x}
                                    y={item.diodeCenter.y}
                                    fill={PCB_COLOR.silkscreen}
                                    fontSize={DIODE_REFERENCE_FONT_MM}
                                    opacity={DIODE_REFERENCE_OPACITY}>
                                    {item.diodeReference}
                                </text>
                            </>
                        ) : null}
                        {layers.hasMatrix ? (
                            <text
                                {...CENTERED_TEXT}
                                x={roundCoordinate(item.center.x)}
                                y={roundCoordinate(item.center.y - MATRIX_LABEL_OFFSET_MM)}
                                fill={PCB_COLOR.matrixLabel}
                                fontSize={MATRIX_LABEL_FONT_MM}>
                                {item.matrixLabel}
                            </text>
                        ) : null}
                    </g>
                ))}
            </svg>
        </div>
    )
}
