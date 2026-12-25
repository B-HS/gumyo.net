import type { FC } from 'react'
import { polygonToPath, roundCoordinate } from '@entities/keyboard-studio/kle/geometry'
import type { PlateGeometry } from '@entities/keyboard-studio/plate/types'

export type PlateDrawingProps = { plate: PlateGeometry }

const PADDING_RATIO = 0.08
const LABEL_FONT_SIZE_RATIO = 0.035
const LABEL_OFFSET_RATIO = 0.35

export const PlateDrawing: FC<PlateDrawingProps> = ({ plate }) => {
    const { outline, holes, widthMm, heightMm } = plate
    const minX = Math.min(...outline.map(({ x }) => x))
    const minY = Math.min(...outline.map(({ y }) => y))
    const span = Math.max(widthMm, heightMm)
    const padding = span * PADDING_RATIO
    const labelFontSize = roundCoordinate(span * LABEL_FONT_SIZE_RATIO)
    const labelOffset = padding * LABEL_OFFSET_RATIO
    const heightLabelX = roundCoordinate(minX - labelOffset)
    const heightLabelY = roundCoordinate(minY + heightMm / 2)
    const viewBox = [minX - padding, minY - padding, widthMm + padding * 2, heightMm + padding * 2].map(roundCoordinate).join(' ')

    return (
        <div data-slot='plate-drawing' className='flex min-h-72 flex-1 items-center justify-center overflow-hidden bg-sidebar p-4'>
            <svg viewBox={viewBox} className='max-h-full w-full' role='img' aria-label='Switch plate preview'>
                <path
                    d={[outline, ...holes].map(polygonToPath).join(' ')}
                    fillRule='evenodd'
                    strokeWidth={1}
                    vectorEffect='non-scaling-stroke'
                    className='fill-muted-foreground/20 stroke-muted-foreground'
                />
                <text
                    x={roundCoordinate(minX + widthMm / 2)}
                    y={roundCoordinate(minY - labelOffset)}
                    textAnchor='middle'
                    fontSize={labelFontSize}
                    className='fill-muted-foreground'>
                    {`${widthMm.toFixed(1)} mm`}
                </text>
                <text
                    x={heightLabelX}
                    y={heightLabelY}
                    textAnchor='middle'
                    fontSize={labelFontSize}
                    transform={`rotate(-90 ${heightLabelX} ${heightLabelY})`}
                    className='fill-muted-foreground'>
                    {`${heightMm.toFixed(1)} mm`}
                </text>
            </svg>
        </div>
    )
}
