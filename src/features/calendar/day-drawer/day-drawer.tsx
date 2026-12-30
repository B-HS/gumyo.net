'use client'

import { type FC, useRef, useState } from 'react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@sharpening/core/components/drawer'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { getOccurrenceAnchor } from '@features/calendar/calendar-context/occurrence-anchor'
import { computeWeekRows } from '@features/calendar/month-grid/month-grid'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { formatDateOnly } from '@shared/lib/date-only'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { EmptyState } from '@shared/ui/empty-state'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const { common, grid } = CALENDAR_MESSAGES

export const DayDrawer: FC = () => {
    const openerRef = useRef<Element | null>(null)
    const chosenEventRef = useRef<CalendarOccurrence | null>(null)
    const { today, overlay, groups, visibleEvents, gridRef, openOverlay, closeOverlay, selectOccurrence, focusGrid } = useCalendar()
    const [date, setDate] = useState(today)

    const isOpen = overlay?.kind === 'day'
    if (isOpen && overlay.date !== date) setDate(overlay.date)

    const [{ layouts, overflowByDay }] = computeWeekRows([date], visibleEvents)
    const dayEvents = [...layouts.map(({ event }) => event), ...overflowByDay[0]]
    const groupById = new Map(groups.map((group) => [group.id, group]))

    const handleEventClick = (event: CalendarOccurrence) => {
        chosenEventRef.current = event
        closeOverlay()
    }

    const handleCloseAutoFocus = (focusEvent: Event) => {
        const event = chosenEventRef.current
        chosenEventRef.current = null
        if (event && gridRef.current) {
            focusEvent.preventDefault()
            focusGrid()
            selectOccurrence(event)
            openOverlay({ kind: 'detail', event, anchor: getOccurrenceAnchor(gridRef.current, event), shouldTakeFocus: true })
            return
        }
        if (openerRef.current?.isConnected) return
        focusEvent.preventDefault()
        focusGrid()
    }

    return (
        <Drawer open={isOpen} onOpenChange={(isNextOpen) => !isNextOpen && closeOverlay()}>
            <DrawerContent
                aria-describedby={undefined}
                labels={{ close: common.close }}
                className='sm:mx-auto sm:max-w-xl sm:border-x'
                onOpenAutoFocus={() => {
                    openerRef.current = document.activeElement
                }}
                onCloseAutoFocus={handleCloseAutoFocus}>
                <DrawerHeader>
                    <DrawerTitle>{formatDateOnly(date)}</DrawerTitle>
                </DrawerHeader>
                <ScrollFrame className='flex-1'>
                    {dayEvents.length > 0 ? (
                        <RowList label={formatDateOnly(date)} hasClosingLine={false}>
                            {dayEvents.map((event) => {
                                const group = event.groupId === null ? undefined : groupById.get(event.groupId)
                                return (
                                    <ListRow
                                        key={event.occurrenceId}
                                        title={event.title}
                                        leading={<ColorSwatch className={getEventColor(event, groups)} />}
                                        trailing={group?.name}
                                        isWrapped
                                        onClick={() => handleEventClick(event)}
                                    />
                                )
                            })}
                        </RowList>
                    ) : (
                        <EmptyState title={grid.noEvents} size='section' />
                    )}
                </ScrollFrame>
            </DrawerContent>
        </Drawer>
    )
}
