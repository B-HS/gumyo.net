import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { createArrowPath } from '@entities/memo/database/row-dependencies'

/** Where a bar begins and ends, how many lines below the first one it stands, and whether it begins before the other one is done. */
export type ArrowSource = { id: string; end: number; line: number; isTooSoon: boolean }

type DependencyArrowsProps = { sources: readonly ArrowSource[]; start: number; line: number }

const LINE_HEIGHT_PX = 36
const BAR_HEIGHT_PX = 24
const HEAD_PX = 4
const MIDDLE_PX = LINE_HEIGHT_PX / 2
/** Room for the parts of a line that go around a bar. */
const MARGIN_PX = 12

/** Lines to the bar of a row from the ones that have to be done before it. They are drawn from the row, over the lines between. */
export const DependencyArrows: FC<DependencyArrowsProps> = ({ sources, start, line }) => {
    const ends = [start, ...sources.map(({ end }) => end)]
    const lines = [line, ...sources.map((source) => source.line)]
    const box = {
        x: Math.min(...ends) - MARGIN_PX,
        y: (Math.min(...lines) - line) * LINE_HEIGHT_PX,
        width: Math.max(...ends) - Math.min(...ends) + 2 * MARGIN_PX,
        height: (Math.max(...lines) - Math.min(...lines) + 1) * LINE_HEIGHT_PX,
    }

    return (
        <svg
            aria-hidden='true'
            data-slot='dependency-arrows'
            viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
            width={box.width}
            height={box.height}
            style={{ insetInlineStart: box.x, top: box.y }}
            className='pointer-events-none absolute z-10 max-w-none'>
            {sources.map((source) => (
                <g key={source.id} className={cn('stroke-muted-foreground', source.isTooSoon && 'stroke-destructive')} fill='none'>
                    <path
                        d={createArrowPath(
                            { x: source.end, y: (source.line - line) * LINE_HEIGHT_PX + MIDDLE_PX },
                            { x: start, y: MIDDLE_PX },
                            { lineHeight: LINE_HEIGHT_PX, barHeight: BAR_HEIGHT_PX },
                        )}
                    />
                    <path d={`M${start - HEAD_PX} ${MIDDLE_PX - HEAD_PX}L${start} ${MIDDLE_PX}L${start - HEAD_PX} ${MIDDLE_PX + HEAD_PX}`} />
                </g>
            ))}
        </svg>
    )
}
