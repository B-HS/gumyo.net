'use client'

import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { EventSearchRow } from '@features/calendar/event-search/event-search-row'
import { CalendarMiniMonth } from '@features/calendar/sidebar/calendar-mini-month'
import { GroupSection } from '@features/calendar/sidebar/group-section'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type CalendarSidebarProps = {
    className?: string
    onOpenSearch: () => void
    children: ReactNode
}

export const CalendarSidebar: FC<CalendarSidebarProps> = ({ className, onOpenSearch, children }) => (
    <ScrollFrame className={cn('shrink-0 bg-sidebar text-sidebar-foreground', className)} contentClassName='contents'>
        <CalendarMiniMonth />
        <EventSearchRow onOpen={onOpenSearch} />
        <GroupSection />
        {children}
    </ScrollFrame>
)
