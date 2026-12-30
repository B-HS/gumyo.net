'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { getCalendarErrorMessage } from '@entities/hub-calendar/hub-calendar.query'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { CalendarHeader } from '@features/calendar/calendar-header/calendar-header'
import { DayDrawer } from '@features/calendar/day-drawer/day-drawer'
import { EventDeleteDialog } from '@features/calendar/event-delete-dialog/event-delete-dialog'
import { EventDetailPopover } from '@features/calendar/event-detail/event-detail-popover'
import { EventCreateDialog } from '@features/calendar/event-editor/event-create-dialog'
import { EventEditPopover } from '@features/calendar/event-editor/event-edit-popover'
import { MonthGridView } from '@features/calendar/month-grid/month-grid-view'
import { RecurrenceScopeDialog } from '@features/calendar/recurrence-scope/recurrence-scope-dialog'
import { CalendarSidebar } from '@features/calendar/sidebar/calendar-sidebar'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { getSiteConfig } from '@shared/constants/site'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { BarSheet } from '@shared/ui/bar-sheet'
import { BrandLink } from '@shared/ui/brand-link'
import { LoadError } from '@shared/ui/load-error'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { AccountCell } from '@widgets/calendar/account-cell/account-cell'
import { AiChatWidget } from '@widgets/calendar/ai-chat/ai-chat-widget'
import { CalendarExport } from '@widgets/calendar/calendar-export/calendar-export'
import { EventSearch } from '@widgets/calendar/event-search/event-search'

const { common, grid, sidebar } = CALENDAR_MESSAGES

export const CalendarScreen: FC = () => {
    const shouldOpenSearchRef = useRef(false)
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isAiOpen, setIsAiOpen] = useState(false)

    const { month, gridMonth, isRefreshing, loadError, gridRef, retry, openOverlay, focusGrid } = useCalendar()
    const { data: aiProviders = [] } = useQuery(aiProvidersQueryOptions())
    const isMobile = useIsMobile()
    const hasAi = aiProviders.some(({ status }) => status === 'active')
    if (isMenuOpen && !isMobile) setIsMenuOpen(false)

    const openSearch = () => openOverlay({ kind: 'search' })

    const handleMenuSearch = () => {
        shouldOpenSearchRef.current = true
        setIsMenuOpen(false)
    }

    const handleMenuCloseAutoFocus = (event: Event) => {
        if (!shouldOpenSearchRef.current) return
        shouldOpenSearchRef.current = false
        event.preventDefault()
        focusGrid()
        openSearch()
    }

    return (
        <div className='flex h-dvh flex-col overflow-hidden'>
            <CalendarHeader
                onOpenMenu={() => setIsMenuOpen(true)}
                ai={hasAi ? { isOpen: isAiOpen, onToggle: () => setIsAiOpen((isOpen) => !isOpen) } : null}
                account={<AccountCell />}
            />
            <div className='flex min-h-0 flex-1'>
                <CalendarSidebar className='hidden w-rail border-e border-sidebar-border md:flex' onOpenSearch={openSearch}>
                    <CalendarExport />
                </CalendarSidebar>
                <main className='relative flex min-w-0 flex-1 flex-col bg-card after:pointer-events-none after:absolute after:inset-0 after:z-40 after:hidden after:border after:border-ring has-[[role=grid]:focus-visible]:after:block'>
                    {loadError ? (
                        <LoadError
                            title={grid.monthLoadError}
                            description={getCalendarErrorMessage(loadError)}
                            retryLabel={common.retry}
                            nextFocusRef={gridRef}
                            onRetry={retry}
                            className='shrink-0 border-b border-border'
                        />
                    ) : null}
                    <RefreshRegion isRefreshing={isRefreshing} className={cn('flex min-h-0 flex-1 flex-col', gridMonth !== month && 'opacity-60')}>
                        <MonthGridView />
                    </RefreshRegion>
                </main>
                {hasAi ? <AiChatWidget isOpen={isAiOpen} onClose={() => setIsAiOpen(false)} /> : null}
            </div>
            <BarSheet
                isFilled
                isOpen={isMenuOpen}
                size='menu'
                title={<BrandLink name={getSiteConfig('calendar').name} variant='sidebar' />}
                accessibleTitle={sidebar.menu}
                description={sidebar.description}
                closeLabel={common.close}
                onOpenChange={setIsMenuOpen}
                onCloseAutoFocus={handleMenuCloseAutoFocus}>
                <CalendarSidebar className='flex-1' onOpenSearch={handleMenuSearch}>
                    <CalendarExport />
                </CalendarSidebar>
            </BarSheet>
            <EventCreateDialog />
            <EventDetailPopover />
            <EventEditPopover />
            <EventDeleteDialog />
            <DayDrawer />
            <EventSearch />
            <RecurrenceScopeDialog />
        </div>
    )
}
