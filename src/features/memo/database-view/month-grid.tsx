'use client'

import { Plus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { type DayBar, listMonthWeeks, placeBars, type PlacedBar } from '@entities/memo/database/row-bars'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { addDaysToDateOnly, fromDateOnly } from '@shared/lib/date-only'

/** Where a bar stands in its week. */
export type BarPlace = { style: CSSProperties; className: string }

type MonthGridProps<Bar extends DayBar> = {
    label: string
    /** Any day of it. */
    month: string
    today: string
    bars: readonly Bar[]
    renderBar: (bar: PlacedBar<Bar>, place: BarPlace) => ReactNode
    describeCount: (count: number) => string
    selectedDay?: string
    onDaySelect?: (day: string) => void
    addLabel: (day: string) => string
    /** `null` when nothing can be added. */
    onAdd: ((day: string) => void) | null
}

const DAYS_OF_WEEK = 7
const LANES = 4
const MONTH_LENGTH = 7
const FIRST_LANE_ROW = 2

/** The days of a month with bars over them. Weeks with more bars than there is room for open on a press. */
export const MonthGrid = <Bar extends DayBar>({
    label,
    month,
    today,
    bars,
    renderBar,
    describeCount,
    selectedDay,
    onDaySelect,
    addLabel,
    onAdd,
}: MonthGridProps<Bar>) => {
    const [openWeeks, setOpenWeeks] = useState<readonly string[]>([])

    const locale = useLocale()
    const t = useTranslations('memo')
    const { weekStartsOn } = useMemoCalendar()

    const weeks = listMonthWeeks(month, weekStartsOn)
    const listDays = (week: string) => Array.from({ length: DAYS_OF_WEEK }, (_, index) => addDaysToDateOnly(week, index))
    const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    const dayFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
    const formatDay = (day: string) => dayFormat.format(fromDateOnly(day))

    const renderWeek = (week: string) => {
        const placed = placeBars(bars, week, DAYS_OF_WEEK)
        const isOpen = openWeeks.includes(week)
        const isShown = ({ lane }: PlacedBar<Bar>) => isOpen || lane < LANES
        const hidden = placed.filter((bar) => !isShown(bar))
        const laneCount = Math.max(1, ...placed.filter(isShown).map(({ lane }) => lane + 1))
        const lastRow = laneCount + FIRST_LANE_ROW

        return (
            <div
                key={week}
                role='row'
                className='relative grid min-h-28 flex-1 grid-cols-7 content-start gap-y-0.5 border-b border-border pb-1.5 md:min-h-32'>
                {listDays(week).map((day, column) => {
                    const isOutside = day.slice(0, MONTH_LENGTH) !== month.slice(0, MONTH_LENGTH)
                    const count = placed.filter(({ start, span }) => column >= start && column < start + span).length
                    return (
                        <div
                            key={day}
                            role='gridcell'
                            data-day={day}
                            aria-label={`${formatDay(day)}, ${describeCount(count)}`}
                            aria-selected={selectedDay === undefined ? undefined : day === selectedDay}
                            style={{ insetInlineStart: `${(column / DAYS_OF_WEEK) * 100}%`, width: `${100 / DAYS_OF_WEEK}%` }}
                            className={cn(
                                'group/day absolute inset-y-0 flex items-start justify-between border-e border-border p-1 last:border-e-0',
                                isOutside && 'bg-muted/40',
                                day === selectedDay && 'bg-foreground/8',
                            )}>
                            {onDaySelect === undefined ? null : (
                                <button
                                    type='button'
                                    aria-label={formatDay(day)}
                                    onClick={() => onDaySelect(day)}
                                    className='absolute inset-0 outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
                                />
                            )}
                            <span
                                className={cn(
                                    'pointer-events-none flex h-5 min-w-5 items-center justify-center px-1 font-mono text-2xs tabular-nums',
                                    isOutside && 'text-muted-foreground',
                                    day === today && 'bg-foreground text-background',
                                )}>
                                {Number(day.slice(-2))}
                            </span>
                            {onAdd === null ? null : (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-xs'
                                    aria-label={addLabel(formatDay(day))}
                                    onClick={() => onAdd(day)}
                                    className='relative size-5 opacity-0 group-hover/day:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-60'>
                                    <Plus aria-hidden='true' />
                                </Button>
                            )}
                        </div>
                    )
                })}
                <span aria-hidden='true' className='pointer-events-none col-span-7 row-start-1 h-7' />
                {placed.filter(isShown).map((bar) =>
                    renderBar(bar, {
                        style: { gridColumn: `${bar.start + 1} / span ${bar.span}`, gridRow: bar.lane + FIRST_LANE_ROW },
                        className: cn(bar.isStart && 'ms-1', bar.isEnd && 'me-1'),
                    }),
                )}
                {hidden.length === 0
                    ? null
                    : listDays(week).map((day, column) => {
                          const count = hidden.filter(({ start, span }) => column >= start && column < start + span).length
                          if (count === 0) return null
                          return (
                              <button
                                  key={day}
                                  type='button'
                                  onClick={() => setOpenWeeks([...openWeeks, week])}
                                  style={{ gridColumn: column + 1, gridRow: lastRow }}
                                  className='relative mx-1 h-5 truncate px-1.5 text-start text-2xs text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-1 focus-visible:ring-ring'>
                                  {t('database.moreOnDay', { count })}
                              </button>
                          )
                      })}
            </div>
        )
    }

    return (
        <div role='grid' aria-label={label} className='flex flex-1 flex-col'>
            <div role='row' className='grid h-7 shrink-0 grid-cols-7 border-b border-border bg-muted/35 md:sticky md:top-0 md:z-10 md:bg-background'>
                {listDays(weeks[0] ?? today).map((day) => (
                    <span
                        key={day}
                        role='columnheader'
                        className='flex items-center justify-center border-e border-border text-2xs font-medium text-muted-foreground last:border-e-0'>
                        {weekdayFormat.format(fromDateOnly(day))}
                    </span>
                ))}
            </div>
            {weeks.map(renderWeek)}
        </div>
    )
}
