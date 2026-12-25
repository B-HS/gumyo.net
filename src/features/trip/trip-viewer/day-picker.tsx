'use client'

import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type FC, type KeyboardEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Calendar } from '@sharpening/core/components/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { Progress } from '@sharpening/core/components/progress'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import type { TripDayDetail } from '@entities/trip/trip/trip.type'
import { formatDateOnlyMonthDay, fromDateOnly, toDateOnly } from '@shared/lib/date-only'
import { toPercent } from '@shared/lib/math'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { RatioText } from '@shared/ui/ratio-text'

export type DayPickerItem = Pick<TripDayDetail, 'id' | 'date' | 'shortLabel'> & {
    completedCount: number
    totalCount: number
}

export type DayPickerProps = {
    days: readonly DayPickerItem[]
    activeDayIndex: number
    panelId: string
    onSelect: (dayIndex: number) => void
}

type ScrollState = { isOverflowing: boolean; canScrollPrev: boolean; canScrollNext: boolean }

const SCROLL_EPSILON = 1
const IDLE_SCROLL_STATE: ScrollState = { isOverflowing: false, canScrollPrev: false, canScrollNext: false }
const DAY_OFFSET_BY_KEY = new Map([
    ['ArrowLeft', -1],
    ['ArrowRight', 1],
])

const readScrollState = ({ scrollWidth, clientWidth, scrollLeft }: HTMLElement): ScrollState => {
    const maxScroll = scrollWidth - clientWidth
    if (maxScroll <= SCROLL_EPSILON) return IDLE_SCROLL_STATE
    return {
        isOverflowing: true,
        canScrollPrev: scrollLeft > SCROLL_EPSILON,
        canScrollNext: scrollLeft < maxScroll - SCROLL_EPSILON,
    }
}

export const DayPicker: FC<DayPickerProps> = ({ days, activeDayIndex, panelId, onSelect }) => {
    const t = useTranslations('tripViewer')
    const scrollRef = useRef<HTMLDivElement>(null)
    const activeButtonRef = useRef<HTMLButtonElement>(null)
    const [scrollState, setScrollState] = useState(IDLE_SCROLL_STATE)
    const [isCalendarOpen, setIsCalendarOpen] = useState(false)

    const { isOverflowing, canScrollPrev, canScrollNext } = scrollState
    const dayIndexByDate = new Map(days.map((day, index) => [day.date, index]))

    const scrollByPage = (direction: -1 | 1) => {
        const node = scrollRef.current
        node?.scrollBy({ left: direction * node.clientWidth, behavior: 'smooth' })
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        const offset = DAY_OFFSET_BY_KEY.get(event.key)
        if (offset === undefined) return

        event.preventDefault()
        const nextIndex = activeDayIndex + offset
        if (nextIndex >= 0 && nextIndex < days.length) onSelect(nextIndex)
    }

    const handleCalendarSelect = (date: Date) => {
        const index = dayIndexByDate.get(toDateOnly(date))
        if (index === undefined) return

        onSelect(index)
        setIsCalendarOpen(false)
    }

    useEffect(() => {
        const node = scrollRef.current
        if (!node) return

        const update = () => setScrollState(readScrollState(node))
        const observer = new ResizeObserver(update)
        observer.observe(node)
        node.addEventListener('scroll', update, { passive: true })
        return () => {
            observer.disconnect()
            node.removeEventListener('scroll', update)
        }
    }, [])

    useEffect(() => {
        activeButtonRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' })
    }, [activeDayIndex])

    return (
        <nav className='flex min-w-0 flex-col border-b border-border bg-background' aria-label={t('dayNavAria')}>
            <div className='flex items-stretch'>
                {isOverflowing && (
                    <BarIconButton label={t('prevDayAria')} line='end' disabled={!canScrollPrev} onClick={() => scrollByPage(-1)}>
                        <ChevronLeft aria-hidden='true' />
                    </BarIconButton>
                )}
                <div
                    ref={scrollRef}
                    className='flex min-w-0 flex-1 snap-x snap-proximity [scrollbar-width:none] gap-px overflow-x-auto bg-border [&::-webkit-scrollbar]:hidden'
                    onKeyDown={handleKeyDown}>
                    {days.map((day, dayIndex) => {
                        const isActive = dayIndex === activeDayIndex

                        return (
                            <Button
                                key={day.id}
                                ref={isActive ? activeButtonRef : null}
                                type='button'
                                variant='ghost'
                                size='bar'
                                aria-pressed={isActive}
                                aria-controls={panelId}
                                className={cn(
                                    'h-auto min-h-20 min-w-24 flex-1 snap-start flex-col items-stretch gap-1 py-2 text-start leading-normal',
                                    isActive
                                        ? 'bg-card shadow-[inset_0_-1px_0_0_var(--sp-foreground)] hover:bg-card'
                                        : 'bg-background hover:bg-muted',
                                )}
                                onClick={() => onSelect(dayIndex)}>
                                <span className='block truncate font-mono text-2xs font-normal text-muted-foreground tabular-nums'>
                                    {formatDateOnlyMonthDay(day.date)}
                                </span>
                                <strong className='block truncate text-sm font-semibold'>{day.shortLabel}</strong>
                                <span className='flex min-w-0 items-center gap-1.5 font-normal'>
                                    <RatioText value={day.completedCount} total={day.totalCount} />
                                    <Progress aria-hidden='true' value={toPercent(day.completedCount, day.totalCount)} className='min-w-0 flex-1' />
                                </span>
                            </Button>
                        )
                    })}
                </div>
                {isOverflowing && (
                    <BarIconButton label={t('nextDayAria')} disabled={!canScrollNext} onClick={() => scrollByPage(1)}>
                        <ChevronRight aria-hidden='true' />
                    </BarIconButton>
                )}
                <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                    <PopoverTrigger asChild>
                        <BarIconButton
                            label={t('pickDateAria')}
                            className='w-12 flex-col gap-1'
                            text={
                                <span className='font-mono text-2xs tabular-nums'>
                                    {activeDayIndex + 1}/{days.length}
                                </span>
                            }>
                            <CalendarDays aria-hidden='true' />
                        </BarIconButton>
                    </PopoverTrigger>
                    <PopoverContent align='end' className='w-auto border-0'>
                        <Calendar
                            selected={fromDateOnly(days.at(activeDayIndex)?.date)}
                            defaultMonth={fromDateOnly(days.at(0)?.date)}
                            hasTodayMark
                            isDateDisabled={(date) => !dayIndexByDate.has(toDateOnly(date))}
                            onSelect={handleCalendarSelect}
                        />
                    </PopoverContent>
                </Popover>
            </div>
            {isOverflowing && (
                <div aria-hidden='true' className='border-t border-border bg-card'>
                    <VirtualScroll mode='container' orientation='horizontal' isAlwaysVisible enableWheelHorizontal={false} targetRef={scrollRef} />
                </div>
            )}
        </nav>
    )
}
