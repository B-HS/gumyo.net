'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { getMonthGridDates } from '@features/calendar/month-grid/month-grid'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { getMonthStart } from '@shared/lib/date-only'
import { BarIconButton } from '@shared/ui/bar-icon-button'

const { grid } = CALENDAR_MESSAGES

export const CalendarMiniMonth: FC = () => {
    const { today, month: monthDate, showMonth } = useCalendar()

    const [year, month] = monthDate.split('-')

    return (
        <div data-slot='calendar-mini-month' className='shrink-0 border-b border-sidebar-border'>
            <div className='flex h-sub-bar items-stretch border-b border-sidebar-border'>
                <span className='flex min-w-0 flex-1 items-center px-3.5 text-xs font-semibold tabular-nums'>
                    {year}.{month}
                </span>
                <BarIconButton label={grid.previousMonth} onClick={() => showMonth(-1)}>
                    <ChevronLeft aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label={grid.nextMonth} onClick={() => showMonth(1)}>
                    <ChevronRight aria-hidden='true' />
                </BarIconButton>
            </div>
            <div className='grid grid-cols-7 gap-px p-3 text-center'>
                {grid.weekdays.map((weekday) => (
                    <span key={weekday} className='py-1 text-3xs leading-3 font-medium text-muted-foreground'>
                        {weekday}
                    </span>
                ))}
                {getMonthGridDates(monthDate).map((date) => {
                    const isInMonth = getMonthStart(date) === getMonthStart(monthDate)
                    return (
                        <span
                            key={date}
                            className={cn(
                                'flex h-7 items-center justify-center rounded-[var(--sp-radius-control)] text-2xs font-medium tabular-nums',
                                isInMonth && date === today && 'bg-primary text-primary-foreground',
                            )}>
                            {isInMonth ? Number(date.split('-')[2]) : null}
                        </span>
                    )
                })}
            </div>
        </div>
    )
}
