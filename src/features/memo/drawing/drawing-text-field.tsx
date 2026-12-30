'use client'

import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { DRAWING_FONT } from '@features/memo/drawing/draw-paper'
import { DRAWING_COLORS, type DrawingColor, PAPER_WIDTH } from '@features/memo/drawing/drawing'
import { TEXT_LINE_HEIGHT } from '@features/memo/drawing/drawing-items'

type DrawingTextFieldProps = {
    label: string
    /** Read once. */
    initialText: string
    x: number
    y: number
    paperHeight: number
    size: number
    color: DrawingColor
    isInk: boolean
    onLeave: (text: string) => void
}

const PERCENT = 100

/** Writes a text on the paper, as large as it will stand there. */
export const DrawingTextField: FC<DrawingTextFieldProps> = ({ label, initialText, x, y, paperHeight, size, color, isInk, onLeave }) => {
    const [text, setText] = useState(initialText)

    return (
        <textarea
            autoFocus
            aria-label={label}
            value={text}
            rows={text.split('\n').length}
            wrap='off'
            onChange={({ target }) => setText(target.value)}
            onBlur={() => onLeave(text)}
            onKeyDown={(event) => {
                event.stopPropagation()
                if (event.key === 'Escape') event.currentTarget.blur()
            }}
            style={{
                left: `${(x / PAPER_WIDTH) * PERCENT}%`,
                top: `${(y / paperHeight) * PERCENT}%`,
                fontFamily: DRAWING_FONT,
                fontSize: `${(size / PAPER_WIDTH) * PERCENT}cqw`,
                lineHeight: TEXT_LINE_HEIGHT,
                color: DRAWING_COLORS[color],
            }}
            className={cn(
                'absolute field-sizing-content min-w-24 resize-none overflow-hidden border-0 bg-transparent p-0 whitespace-pre outline-1 outline-signal outline-dashed',
                isInk && 'memo-drawing-ink',
            )}
        />
    )
}
