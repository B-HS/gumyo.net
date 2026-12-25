import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CalendarEventPeriod } from '@entities/hub-calendar/hub-calendar.type'
import { formatEventPeriod } from '@features/gumyo/event-period/format-event-period'

export type EventPeriodProps = { period: CalendarEventPeriod; className?: string }

/** Start and end of an event on the clock of its owner. Use `Timestamp` for instants, which are shown in Korean time. */
export const EventPeriod: FC<EventPeriodProps> = ({ period, className }) => (
    <span className={cn('font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums', className)}>{formatEventPeriod(period)}</span>
)
