'use client'

import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, type PointerEvent, useState } from 'react'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import type { CalendarItem } from '@entities/memo/calendar/calendar-items'
import { sortItems } from '@entities/memo/calendar/calendar-items'
import { type BarChange, changeBar } from '@entities/memo/database/row-bars'
import { addMonthsToDateOnly } from '@entities/memo/database/row-period'
import { getCalendarRange } from '@features/memo/calendar/calendar-range'
import { useCalendarItems, useEventGroups } from '@features/memo/calendar/use-calendar-items'
import { useConnectedPages } from '@features/memo/calendar/use-connected-pages'
import { useEventCommands } from '@features/memo/calendar/use-event-commands'
import { findDayAt } from '@features/memo/database-view/find-day-at'
import { MonthGrid } from '@features/memo/database-view/month-grid'
import { useDayDrag } from '@features/memo/database-view/use-day-drag'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { fromDateOnly } from '@shared/lib/date-only'
import { createListHref, type MemoCalendarView } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { LoadError } from '@shared/ui/load-error'
import { CalendarBar } from '@widgets/memo/calendar-pane/calendar-bar'
import { CalendarStatus } from '@widgets/memo/calendar-pane/calendar-status'
import { useCalendarActions } from '@widgets/memo/calendar-pane/use-calendar-actions'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type MonthPaneProps = { view: MemoCalendarView; onDialogOpen: (dialog: MemoDialog) => void }

const MONTH_LENGTH = 7

/** The month of the chosen day, with the events, the dates of the rows and the reminders on it. */
export const MonthPane: FC<MonthPaneProps> = ({ view, onDialogOpen }) => {
    /** Where the user has put a bar that the hub does not have there yet. */
    const [held, setHeld] = useState<{ id: string; change: BarChange } | null>(null)

    const locale = useLocale()
    const t = useTranslations('memo')
    const { today: localToday, weekStartsOn } = useMemoCalendar()
    const day = view.day ?? localToday
    const { items, state, today, timeZone, isFailed, retry } = useCalendarItems(getCalendarRange(day, weekStartsOn))
    const groups = useEventGroups()
    const { listOf } = useConnectedPages(items)
    const { isReachable } = useEventCommands()
    const { getHref, canMove, move, listActions } = useCalendarActions(onDialogOpen)
    const { startDrag, draggedId, preview, handleClickCapture } = useDayDrag(findDayAt)

    const title = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(fromDateOnly(day))
    const canCreate = state === 'on' && isReachable
    const openDay = (next: string) => openHref(createListHref({ type: 'calendar', day: next, event: null }), 'replaceState')
    const create = (on: string) => onDialogOpen({ type: 'new-event', day: on, page: null })

    /** The first day, or today in its own month. */
    const openMonth = (step: number) => {
        const first = addMonthsToDateOnly(`${day.slice(0, MONTH_LENGTH)}-01`, step)
        openDay(first.slice(0, MONTH_LENGTH) === today.slice(0, MONTH_LENGTH) ? today : first)
    }

    const drop = async (item: CalendarItem, change: BarChange) => {
        setHeld({ id: item.id, change })
        await move(item, change)
        setHeld(null)
    }

    const place = (item: CalendarItem) => (held?.id === item.id ? changeBar(item, held.change) : preview(item.id, item))

    return (
        <MemoPane
            label={title}
            title={title}
            end={
                <>
                    <BarButton label={t('event.today')} onClick={() => openDay(today)} />
                    <BarIconButton isWide label={t('event.back')} onClick={() => openMonth(-1)}>
                        <ChevronLeft aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton isWide label={t('event.forward')} onClick={() => openMonth(1)}>
                        <ChevronRight aria-hidden='true' />
                    </BarIconButton>
                    {canCreate ? <BarButton tone='primary' label={t('event.new')} icon={<Plus />} onClick={() => create(day)} /> : null}
                </>
            }
            status={<CalendarStatus timeZone={timeZone} />}>
            {isFailed ? <LoadError title={t('event.loadFailed')} retryLabel={t('retry')} onRetry={retry} /> : null}
            <MonthGrid
                label={`${t('calendar')}, ${title}`}
                month={day}
                today={today}
                selectedDay={day}
                onDaySelect={openDay}
                bars={sortItems(items).map(place)}
                describeCount={(count) => t('event.count', { count })}
                addLabel={(on) => t('event.createOn', { day: on })}
                onAdd={canCreate ? create : null}
                renderBar={(item, barPlace) => (
                    <CalendarBar
                        key={item.id}
                        item={item}
                        href={getHref(item, item.from)}
                        colorClassName={item.kind === 'event' ? getEventColor(item.event, groups) : null}
                        hasMemo={item.kind === 'event' && listOf(item.event.id, item.event.occurrenceDate).length > 0}
                        isOpened={item.kind === 'event' && view.event?.uid === item.event.id && view.event.date === item.event.occurrenceDate}
                        isDragged={item.id === draggedId}
                        onDragStart={
                            canMove(item)
                                ? (event: PointerEvent<HTMLElement>, kind) => startDrag(event, item.id, kind, (change) => void drop(item, change))
                                : null
                        }
                        onClickCapture={handleClickCapture}
                        actions={listActions(item)}
                        place={barPlace}
                    />
                )}
            />
        </MemoPane>
    )
}
