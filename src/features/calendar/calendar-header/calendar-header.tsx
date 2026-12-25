'use client'

import { BotMessageSquare, ChevronLeft, ChevronRight, Menu } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { getSiteConfig } from '@shared/constants/site'
import { SITE_TRACK } from '@shared/constants/site-track'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BrandLink } from '@shared/ui/brand-link'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

export type CalendarHeaderProps = {
    onOpenMenu: () => void
    ai: { isOpen: boolean; onToggle: () => void } | null
    account: ReactNode
}

const { ai: aiMessages, grid, header, sidebar } = CALENDAR_MESSAGES

export const CalendarHeader: FC<CalendarHeaderProps> = ({ onOpenMenu, ai, account }) => {
    const { month: monthDate, showMonth, showToday } = useCalendar()

    const [year, month] = monthDate.split('-')

    return (
        <SiteHeader
            brand={
                <>
                    <BarIconButton label={sidebar.open} line='end' className='md:hidden' onClick={onOpenMenu}>
                        <Menu aria-hidden='true' />
                    </BarIconButton>
                    <BrandLink name={getSiteConfig('calendar').name} className='hidden md:flex' />
                </>
            }
            end={
                <>
                    {ai ? (
                        <BarIconButton label={aiMessages.title} isActive={ai.isOpen} onClick={ai.onToggle}>
                            <BotMessageSquare aria-hidden='true' />
                        </BarIconButton>
                    ) : null}
                    <div role='toolbar' aria-label={grid.navigation} className='flex items-stretch'>
                        <BarButton label={grid.today} className={cn(SITE_TRACK.TEXT, 'min-w-0 *:px-0')} onClick={showToday} />
                        <BarIconButton label={grid.previousMonth} onClick={() => showMonth(-1)}>
                            <ChevronLeft aria-hidden='true' />
                        </BarIconButton>
                        <BarIconButton label={grid.nextMonth} onClick={() => showMonth(1)}>
                            <ChevronRight aria-hidden='true' />
                        </BarIconButton>
                    </div>
                    <ThemeButton labels={header.theme} />
                    {account}
                </>
            }>
            <h1 aria-live='polite' className='flex min-w-0 flex-1 items-center px-3.5 text-xs font-semibold tabular-nums'>
                <span aria-hidden='true' className='truncate leading-normal'>
                    {year}.{month}
                </span>
                <span className='sr-only'>{formatLabel(grid.monthName, { year, month: Number(month) })}</span>
            </h1>
        </SiteHeader>
    )
}
