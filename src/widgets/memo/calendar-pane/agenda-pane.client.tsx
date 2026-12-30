'use client'

import { Plus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import { listAgendaDays } from '@entities/memo/calendar/calendar-items'
import { CalendarQuestion } from '@features/memo/calendar/calendar-question'
import { AGENDA_DAYS, getCalendarRange } from '@features/memo/calendar/calendar-range'
import { MiniMonth } from '@features/memo/calendar/mini-month'
import { useCalendarItems, useEventGroups } from '@features/memo/calendar/use-calendar-items'
import { useConnectedPages } from '@features/memo/calendar/use-connected-pages'
import { useEventCommands } from '@features/memo/calendar/use-event-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { addDaysToDateOnly, fromDateOnly } from '@shared/lib/date-only'
import { APP_PATH } from '@shared/memo/constants/site'
import { createListHref, createPageHref, type MemoCalendarView } from '@shared/memo/lib/memo-route'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import { AgendaRow } from '@widgets/memo/calendar-pane/agenda-row'
import { CalendarStatus } from '@widgets/memo/calendar-pane/calendar-status'
import { useCalendarActions } from '@widgets/memo/calendar-pane/use-calendar-actions'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type AgendaPaneProps = {
    view: MemoCalendarView
    /** The memo that is open beside the list. The whole month has no room then. */
    selectedPageId: string | null
    onDialogOpen: (dialog: MemoDialog) => void
}

const SKELETON_COUNT = 6

/** What is on the chosen day and on the days after it, in the place of the list. */
export const AgendaPane: FC<AgendaPaneProps> = ({ view, selectedPageId, onDialogOpen }) => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const { today: localToday, weekStartsOn } = useMemoCalendar()
    const day = view.day ?? localToday
    const { items, state, today, timeZone, isLoading, isFailed, retry, countOn } = useCalendarItems(getCalendarRange(day, weekStartsOn))
    const groups = useEventGroups()
    const { listOf } = useConnectedPages(items)
    const { isReachable } = useEventCommands()
    const { getHref, listActions } = useCalendarActions(onDialogOpen)

    const canCreate = state === 'on' && isReachable
    const days = listAgendaDays(
        items,
        Array.from({ length: AGENDA_DAYS }, (_, index) => addDaysToDateOnly(day, index)),
    )
    const format = new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', weekday: 'long' })

    /** An open memo stays open while the days beside it change. */
    const openDay = (next: string) => {
        const target: MemoCalendarView = { type: 'calendar', day: next, event: null }
        openHref(selectedPageId === null ? createListHref(target) : createPageHref(selectedPageId, target), 'replaceState')
    }

    const renderDays = () => {
        if (isLoading) return <ListSkeleton label={t('calendar')} variant='double' count={SKELETON_COUNT} />
        return days.map(({ day: on, items: found }) => (
            <section key={on} aria-label={format.format(fromDateOnly(on))}>
                <SectionBar
                    title={format.format(fromDateOnly(on))}
                    headingTag='h3'
                    meta={on === today ? <span className='shrink-0 text-2xs text-muted-foreground'>{t('event.today')}</span> : undefined}
                    count={found.length === 0 ? undefined : found.length}
                    end={
                        canCreate ? (
                            <BarIconButton
                                label={t('event.createOn', { day: format.format(fromDateOnly(on)) })}
                                onClick={() => onDialogOpen({ type: 'new-event', day: on, page: null })}>
                                <Plus aria-hidden='true' />
                            </BarIconButton>
                        ) : undefined
                    }
                />
                {found.length === 0 ? (
                    <p className='border-b border-border px-3.5 py-3 text-2xs leading-normal text-muted-foreground'>{t('event.empty')}</p>
                ) : (
                    <ul>
                        {found.map((item) => (
                            <AgendaRow
                                key={item.id}
                                item={item}
                                day={on}
                                href={getHref(item, day)}
                                colorClassName={item.kind === 'event' ? getEventColor(item.event, groups) : null}
                                hasMemo={item.kind === 'event' && listOf(item.event.id, item.event.occurrenceDate).length > 0}
                                isSelected={item.kind !== 'event' && item.page.id === selectedPageId}
                                actions={listActions(item)}
                            />
                        ))}
                    </ul>
                )}
            </section>
        ))
    }

    return (
        <MemoPane
            label={t('calendar')}
            title={t('calendar')}
            scrollKey={day}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            toolbar={
                <div className={selectedPageId === null ? 'md:hidden' : undefined}>
                    <MiniMonth day={day} today={today} countOn={countOn} onDayChange={openDay} />
                </div>
            }
            status={<CalendarStatus timeZone={timeZone} />}>
            <CalendarQuestion />
            {isFailed ? <LoadError title={t('event.loadFailed')} retryLabel={t('retry')} onRetry={retry} /> : null}
            {renderDays()}
        </MemoPane>
    )
}
