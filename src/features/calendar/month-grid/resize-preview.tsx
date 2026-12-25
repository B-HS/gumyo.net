import type { FC } from 'react'
import { getWeekSegment } from '@features/calendar/month-grid/month-grid'
import { COLUMN_WIDTH_PERCENT, EVENT_GAP_PX, EVENT_HEIGHT_PX } from '@features/calendar/month-grid/month-grid.constant'
import type { EventResizePreview } from '@features/calendar/month-grid/use-event-drag'
import type { resolveGroupColor } from '@shared/constants/event-color'
import { cn } from '@sharpening/core/lib/cn'

type ResizePreviewProps = {
    preview: EventResizePreview
    weekDates: readonly string[]
    color: ReturnType<typeof resolveGroupColor>
}

/** Outlines the part of one week that a resized occurrence will cover. Render it in the layer that holds the bars of that week. */
export const ResizePreview: FC<ResizePreviewProps> = ({ preview: { edge, lane, period }, weekDates, color }) => {
    const segment = getWeekSegment(weekDates, period)
    if (!segment) return null

    const { startCol, span, isStart, isEnd } = segment
    const hasEdge = edge === 'start' ? isStart : isEnd

    return (
        <div
            aria-hidden='true'
            data-slot='resize-preview'
            className='pointer-events-none absolute z-20 overflow-hidden rounded-[var(--sp-radius-control)] border border-signal'
            style={{
                top: lane * (EVENT_HEIGHT_PX + EVENT_GAP_PX),
                left: `calc(${startCol} * ${COLUMN_WIDTH_PERCENT}% + 1px)`,
                width: `calc(${span} * ${COLUMN_WIDTH_PERCENT}% - 2px)`,
                height: EVENT_HEIGHT_PX,
            }}>
            <div className={cn('absolute inset-0 opacity-30', color)} />
            {hasEdge && <div className={cn('absolute inset-y-1 w-px bg-foreground', edge === 'start' ? 'inset-s-1' : 'inset-e-1')} />}
        </div>
    )
}
