import type { FC } from 'react'
import { polygonToPath, polygonToPoints, roundCoordinate } from '@entities/keyboard-studio/kle/geometry'
import type { WiringDiagram } from '@entities/keyboard-studio/pcb/wiring-diagram'
import { getColumnLineColor, getRowLineColor } from '@features/keyboard-studio/wiring-drawing/wiring-line-color'

export type WiringDrawingProps = { diagram: WiringDiagram }

const PADDING_MM = 10
const WIRE_STROKE_MM = 1.1
const OUTLINE_STROKE_MM = 0.3
const NODE_RADIUS_MM = 1.1
const ENCODER_RADIUS_MM = 4.5
const ENCODER_STROKE_MM = 0.6
const LABEL_FONT_MM = 3.6
const LABEL_OFFSET_MM = 3

export const WiringDrawing: FC<WiringDrawingProps> = ({ diagram }) => {
    const { nodes, rows, cols, rowCount, colCount, bounds } = diagram
    const viewBox = [bounds.minX - PADDING_MM, bounds.minY - PADDING_MM, bounds.width + PADDING_MM * 2, bounds.height + PADDING_MM * 2]
        .map(roundCoordinate)
        .join(' ')

    return (
        <div data-slot='wiring-drawing' className='overflow-hidden bg-sidebar p-4'>
            <svg viewBox={viewBox} className='max-h-[60vh] w-full' role='img' aria-label='Handwire wiring diagram'>
                {nodes.map(({ keyIndex, polygon }) => (
                    <path
                        key={`outline-${keyIndex}`}
                        d={polygonToPath(polygon)}
                        strokeWidth={OUTLINE_STROKE_MM}
                        className='fill-muted/50 stroke-muted-foreground'
                    />
                ))}
                {cols.map(({ index, points }) => (
                    <polyline
                        key={`col-${index}`}
                        points={polygonToPoints(points)}
                        fill='none'
                        style={{ stroke: getColumnLineColor(index, colCount) }}
                        strokeWidth={WIRE_STROKE_MM}
                        strokeLinecap='round'
                        strokeLinejoin='round'
                    />
                ))}
                {rows.map(({ index, points }) => (
                    <polyline
                        key={`row-${index}`}
                        points={polygonToPoints(points)}
                        fill='none'
                        style={{ stroke: getRowLineColor(index, rowCount) }}
                        strokeWidth={WIRE_STROKE_MM}
                        strokeLinecap='round'
                        strokeLinejoin='round'
                    />
                ))}
                {nodes.map(({ keyIndex, center, isEncoder }) => (
                    <g key={`node-${keyIndex}`}>
                        <circle cx={roundCoordinate(center.x)} cy={roundCoordinate(center.y)} r={NODE_RADIUS_MM} className='fill-muted-foreground' />
                        {isEncoder ? (
                            <circle
                                cx={roundCoordinate(center.x)}
                                cy={roundCoordinate(center.y)}
                                r={ENCODER_RADIUS_MM}
                                fill='none'
                                strokeWidth={ENCODER_STROKE_MM}
                                className='stroke-primary'
                            />
                        ) : null}
                    </g>
                ))}
                {rows.map(({ index, points }) => {
                    const last = points[points.length - 1]

                    return (
                        <text
                            key={`row-label-${index}`}
                            x={roundCoordinate(last.x + LABEL_OFFSET_MM)}
                            y={roundCoordinate(last.y)}
                            fontSize={LABEL_FONT_MM}
                            dominantBaseline='central'
                            className='fill-muted-foreground'>
                            {`R${index}`}
                        </text>
                    )
                })}
                {cols.map(({ index, points }) => {
                    const last = points[points.length - 1]

                    return (
                        <text
                            key={`col-label-${index}`}
                            x={roundCoordinate(last.x)}
                            y={roundCoordinate(last.y + LABEL_OFFSET_MM + LABEL_FONT_MM)}
                            fontSize={LABEL_FONT_MM}
                            textAnchor='middle'
                            className='fill-muted-foreground'>
                            {`C${index}`}
                        </text>
                    )
                })}
            </svg>
        </div>
    )
}
