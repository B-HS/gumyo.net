'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { listMonthWeeks } from '@entities/memo/database/row-bars'
import { addMonthsToDateOnly } from '@entities/memo/database/row-period'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { addDaysToDateOnly, fromDateOnly } from '@shared/lib/date-only'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type MiniMonthProps = {
    day: string
    today: string
    countOn: (day: string) => number
    onDayChange: (day: string) => void
}

const DAYS_OF_WEEK = 7
const MONTH_LENGTH = 7

/** The month of a day as small numbers, with a mark under those that have something on them. */
export const MiniMonth: FC<MiniMonthProps> = ({ day: selected, today, countOn, onDayChange }) => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const { weekStartsOn } = useMemoCalendar()

    const weeks = listMonthWeeks(selected, weekStartsOn)
    const listDays = (week: string) => Array.from({ length: DAYS_OF_WEEK }, (_, index) => addDaysToDateOnly(week, index))
    const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
    const dayFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
    const title = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(fromDateOnly(selected))

    return (
        <section aria-label={title} data-slot='mini-month' className='shrink-0 border-b border-border bg-card'>
            <div className='flex h-9 items-stretch border-b border-border'>
                <p aria-live='polite' className='flex min-w-0 flex-1 items-center px-3.5 text-xs leading-normal font-semibold tabular-nums'>
                    {title}
                </p>
                <BarIconButton label={t('event.back')} onClick={() => onDayChange(addMonthsToDateOnly(selected, -1))}>
                    <ChevronLeft aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label={t('event.forward')} onClick={() => onDayChange(addMonthsToDateOnly(selected, 1))}>
                    <ChevronRight aria-hidden='true' />
                </BarIconButton>
            </div>
            <div className='grid grid-cols-7 p-2'>
                {listDays(weeks[0] ?? selected).map((day) => (
                    <span key={day} aria-hidden='true' className='flex h-6 items-center justify-center text-2xs text-muted-foreground'>
                        {weekdayFormat.format(fromDateOnly(day))}
                    </span>
                ))}
                {weeks.flatMap(listDays).map((day) => {
                    const count = countOn(day)
                    const isSelected = day === selected
                    return (
                        <button
                            key={day}
                            type='button'
                            aria-label={`${dayFormat.format(fromDateOnly(day))}, ${t('event.count', { count })}`}
                            aria-current={day === today ? 'date' : undefined}
                            aria-pressed={isSelected}
                            onClick={() => onDayChange(day)}
                            className={cn(
                                'relative flex h-9 items-center justify-center font-mono text-2xs tabular-nums outline-none hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset md:h-8',
                                day.slice(0, MONTH_LENGTH) !== selected.slice(0, MONTH_LENGTH) && 'text-muted-foreground/60',
                                day === today && 'font-semibold underline underline-offset-2',
                                isSelected && 'bg-foreground text-background hover:bg-foreground',
                            )}>
                            {Number(day.slice(-2))}
                            {count === 0 ? null : (
                                <span
                                    aria-hidden='true'
                                    className={cn('absolute bottom-1 size-1', isSelected ? 'bg-background' : 'bg-muted-foreground')}
                                />
                            )}
                        </button>
                    )
                })}
            </div>
        </section>
    )
}
