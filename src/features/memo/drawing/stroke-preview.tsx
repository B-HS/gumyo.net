import type { FC } from 'react'
import type { DrawingStroke } from '@features/memo/drawing/drawing'
import { getItemsBox, listPoints } from '@features/memo/drawing/drawing-items'

/** A small picture of strokes, in the color of the text around it. */
export const StrokePreview: FC<{ strokes: readonly DrawingStroke[] }> = ({ strokes }) => {
    const box = getItemsBox(strokes)
    if (box === null) return null

    return (
        <svg aria-hidden='true' viewBox={`${box.left} ${box.top} ${box.right - box.left} ${box.bottom - box.top}`} className='h-10 w-full'>
            {strokes.map((stroke, index) => (
                <polyline
                    key={index}
                    points={listPoints(stroke)
                        .map(({ x, y }) => `${x},${y}`)
                        .join(' ')}
                    fill='none'
                    stroke='currentColor'
                    strokeWidth={stroke.size}
                    strokeLinecap='round'
                    strokeLinejoin='round'
                />
            ))}
        </svg>
    )
}
