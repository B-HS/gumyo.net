'use client'

import type { FC } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { addMonths } from '@features/calendar/month-grid/month-grid'
import { DAYS_IN_WEEK, WEEKS_IN_GRID } from '@features/calendar/month-grid/month-grid.constant'
import type { EventDropData } from '@features/calendar/month-grid/month-grid.type'
import { cn } from '@sharpening/core/lib/cn'

type MonthCellProps = { date: string; dayIndex: number; weekIndex: number }

const DAY_START = 8

export const MonthCell: FC<MonthCellProps> = ({ date, dayIndex, weekIndex }) => {
    const { today, gridMonth, selectedDate, selectDate, openOverlay } = useCalendar()
    const { setNodeRef, isOver } = useDroppable({ id: `cell-${date}`, data: { date } satisfies EventDropData })
    const isInMonth = addMonths(date, 0) === gridMonth
    const isToday = date === today
    const isSelected = date === selectedDate

    return (
        <div
            ref={setNodeRef}
            role='gridcell'
            aria-label={date}
            aria-selected={isSelected}
            aria-current={isToday ? 'date' : undefined}
            data-date={date}
            className={cn(
                'relative min-h-30 border-e border-b border-border bg-card p-0.5',
                dayIndex === 0 && 'text-destructive',
                dayIndex === DAYS_IN_WEEK - 1 && 'border-e-0 text-info',
                weekIndex === WEEKS_IN_GRID - 1 && 'border-b-0',
                !isInMonth && 'bg-background',
                isSelected && 'bg-selection',
                isOver && 'bg-muted outline-1 -outline-offset-1 outline-signal',
            )}
            onClick={() => selectDate(date)}
            onDoubleClick={() => openOverlay({ kind: 'create', date })}>
            <div className={cn('flex h-6 items-center justify-end px-1 text-xs', !isInMonth && 'text-muted-foreground')}>
                <span
                    className={cn(
                        'flex size-5 items-center justify-center',
                        isToday && 'rounded-[var(--sp-radius-control)] bg-primary font-semibold text-primary-foreground',
                    )}>
                    {Number(date.slice(DAY_START))}
                </span>
            </div>
        </div>
    )
}
