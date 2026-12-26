import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { DASHBOARD_CALENDAR_LEVEL_CLASS_NAMES, DASHBOARD_CALENDAR_LEVELS } from '@shared/rbms/constants/dashboard'

type ActivityCalendarDay = { date: string; plays: number }

export type ActivityCalendarProps = {
    days: readonly ActivityCalendarDay[]
    label: string
    getCellLabel: (day: ActivityCalendarDay) => string
    legend: { less: string; more: string }
}

const DAYS_PER_WEEK = 7
const DAYS_FROM_MONDAY_TO_SUNDAY = 6
const FIRST_GRID_ROW = 1

const getLevel = (plays: number) => DASHBOARD_CALENDAR_LEVELS.findLastIndex((threshold) => plays >= threshold)

const getWeekdayFromMonday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + DAYS_FROM_MONDAY_TO_SUNDAY) % DAYS_PER_WEEK

/**
 * The days as weeks side by side, Monday at the top. Each day is a square shaded by how many plays it holds, and the first day starts in the
 * row of its weekday. The whole grid is one image for assistive technology and each square carries its own hover title.
 */
export const ActivityCalendar: FC<ActivityCalendarProps> = ({ days, label, getCellLabel, legend }) => (
    <div data-slot='activity-calendar' className='flex min-w-0 flex-col gap-1.5'>
        <div role='img' aria-label={label} className='grid auto-cols-fr grid-flow-col grid-rows-[repeat(7,auto)] gap-px'>
            {days.map((day, index) => (
                <span
                    key={day.date}
                    title={getCellLabel(day)}
                    className={cn('aspect-square min-w-0', DASHBOARD_CALENDAR_LEVEL_CLASS_NAMES[getLevel(day.plays)])}
                    style={index === 0 ? { gridRowStart: getWeekdayFromMonday(day.date) + FIRST_GRID_ROW } : undefined}
                />
            ))}
        </div>
        <div className='flex flex-wrap items-center justify-between gap-x-2 text-2xs leading-4 text-muted-foreground'>
            <span className='font-mono tabular-nums'>
                {days[0]?.date} – {days.at(-1)?.date}
            </span>
            <span className='flex items-center gap-1'>
                {legend.less}
                {DASHBOARD_CALENDAR_LEVEL_CLASS_NAMES.map((className) => (
                    <span key={className} aria-hidden='true' className={cn('size-2.5', className)} />
                ))}
                {legend.more}
            </span>
        </div>
    </div>
)
