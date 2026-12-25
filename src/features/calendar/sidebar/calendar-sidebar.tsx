'use client'

import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { EventSearchRow } from '@features/calendar/event-search/event-search-row'
import { CalendarMiniMonth } from '@features/calendar/sidebar/calendar-mini-month'
import { GroupSection } from '@features/calendar/sidebar/group-section'

export type CalendarSidebarProps = {
    className?: string
    onOpenSearch: () => void
    children: ReactNode
}

export const CalendarSidebar: FC<CalendarSidebarProps> = ({ className, onOpenSearch, children }) => (
    <div className={cn('flex min-h-0 shrink-0 flex-col overflow-x-hidden overflow-y-auto bg-sidebar text-sidebar-foreground', className)}>
        <CalendarMiniMonth />
        <EventSearchRow onOpen={onOpenSearch} />
        <GroupSection />
        {children}
    </div>
)
