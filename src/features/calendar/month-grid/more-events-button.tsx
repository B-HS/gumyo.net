'use client'

import type { FC } from 'react'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { COLUMN_WIDTH_PERCENT, EVENT_GAP_PX, EVENT_HEIGHT_PX, MAX_VISIBLE_LANES } from '@features/calendar/month-grid/month-grid.constant'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { formatLabel } from '@sharpening/core/lib/labels'
import { Button } from '@sharpening/core/components/button'

type MoreEventsButtonProps = { date: string; dayIndex: number; count: number }

export const MoreEventsButton: FC<MoreEventsButtonProps> = ({ date, dayIndex, count }) => {
    const { openOverlay } = useCalendar()

    return (
        <Button
            variant='ghost'
            size='xs'
            className='pointer-events-auto absolute z-20 min-w-0 justify-start overflow-hidden px-1.5 text-muted-foreground'
            style={{
                top: (MAX_VISIBLE_LANES - 1) * (EVENT_HEIGHT_PX + EVENT_GAP_PX),
                left: `calc(${dayIndex} * ${COLUMN_WIDTH_PERCENT}% + 1px)`,
                width: `calc(${COLUMN_WIDTH_PERCENT}% - 2px)`,
                height: EVENT_HEIGHT_PX,
            }}
            onClick={() => openOverlay({ kind: 'day', date })}>
            <span className='truncate leading-normal'>{formatLabel(CALENDAR_MESSAGES.grid.more, { count })}</span>
        </Button>
    )
}
