'use client'

import { CalendarX2, Ellipsis, Link2, PencilLine, SquarePen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { ConnectedPageOf } from '@entities/hub-memo/hub-memo.schema'
import { toEventItem } from '@entities/memo/calendar/calendar-items'
import { findRepeatChoice } from '@entities/memo/reminder/reminder-choices'
import { repeatSchema } from '@entities/memo/reminder/reminder.schema'
import { ConnectedPageRow } from '@features/memo/calendar/connected-page-row'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { useEventGroups } from '@features/memo/calendar/use-calendar-items'
import { useConnectedPages } from '@features/memo/calendar/use-connected-pages'
import { useConnectionCommands } from '@features/memo/connection/use-connection-commands'
import { useEvent } from '@features/memo/calendar/use-event'
import { useEventCommands } from '@features/memo/calendar/use-event-commands'
import { useItemText } from '@features/memo/calendar/use-item-text'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { createListHref, type MemoEventPlace } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { EmptyState } from '@shared/ui/empty-state'
import { FactList, type FactListItem } from '@shared/ui/fact-list'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PlainText } from '@shared/ui/plain-text'
import { SectionBar } from '@shared/ui/section-bar'
import { CalendarStatus } from '@widgets/memo/calendar-pane/calendar-status'
import { useCalendarActions } from '@widgets/memo/calendar-pane/use-calendar-actions'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type EventPaneProps = { place: MemoEventPlace; onDialogOpen: (dialog: MemoDialog) => void }

/** One time that an event happens, with the memos about it, in the place of the list. */
export const EventPane: FC<EventPaneProps> = ({ place, onDialogOpen }) => {
    const [isWriting, setIsWriting] = useState(false)

    const t = useTranslations('memo')
    const { event, isLoading } = useEvent(place)
    const { timeZone } = useCalendarUse()
    const groups = useEventGroups()
    const { listOf, listOthers } = useConnectedPages(event === null ? [] : [toEventItem(event)])
    const { isReachable } = useEventCommands()
    const { disconnect } = useConnectionCommands()
    const { writeMemo, listActions } = useCalendarActions(onDialogOpen)
    const { formatDays, formatTimes } = useItemText()

    const backHref = createListHref({ type: 'calendar', day: place.date, event: null })
    const lead = <PageBarBack variant='icon' href={backHref} label={t('event.backToDay')} linkComponent={MemoLink} />

    if (event === null)
        return (
            <MemoPane label={t('event.title')} title={t('event.title')} lead={lead}>
                {isLoading ? (
                    <ListSkeleton label={t('event.title')} />
                ) : (
                    <EmptyState title={t('event.missingTitle')} description={t('event.missingDescription')} icon={<CalendarX2 />} />
                )}
            </MemoPane>
        )

    const group = groups.find(({ id }) => id === event.groupId)
    const item = toEventItem(event)
    const own = listOf(event.id, event.occurrenceDate)
    const others = listOthers(event.id, event.occurrenceDate)

    const describeRepeat = ({ rrule }: CalendarOccurrence) => {
        if (rrule === undefined) return null
        /** Until when is left out of the name, since the days themselves show it. */
        const known = repeatSchema.safeParse({ ...rrule, count: undefined, until: undefined })
        const choice = known.success ? findRepeatChoice(known.data) : null
        return choice === null ? t('repeatOther') : t(`repeat.${choice}`)
    }

    const listFacts = (): readonly FactListItem[] => {
        const repeat = describeRepeat(event)
        return [
            {
                id: 'when',
                label: t('event.when'),
                value: `${formatDays(event.startDate, event.endDate, { month: 'long', day: 'numeric', weekday: 'short' })}, ${formatTimes(event)}`,
            },
            ...(repeat === null ? [] : [{ id: 'repeat', label: t('event.repeat'), value: repeat }]),
            ...(event.location === undefined || event.location === '' ? [] : [{ id: 'location', label: t('event.location'), value: event.location }]),
            ...(group === undefined ? [] : [{ id: 'group', label: t('event.group'), value: group.name }]),
            ...(event.status === undefined || event.status === 'confirmed'
                ? []
                : [{ id: 'status', label: t('event.status'), value: t(`event.statusName.${event.status}`) }]),
        ]
    }

    const write = async () => {
        setIsWriting(true)
        await writeMemo(event)
        setIsWriting(false)
    }

    const renderPages = (found: readonly ConnectedPageOf<'event'>[], hasDate: boolean) => (
        <ul>
            {found.map((connected) => (
                <ConnectedPageRow
                    key={connected.id}
                    connected={connected}
                    day={event.startDate}
                    hasDate={hasDate}
                    onDisconnect={isReachable ? () => void disconnect(connected.id) : null}
                />
            ))}
        </ul>
    )

    return (
        <MemoPane
            label={event.title}
            title={t('event.title')}
            lead={lead}
            scrollKey={event.occurrenceId}
            end={
                isReachable ? (
                    <>
                        <BarIconButton isWide label={t('event.edit')} onClick={() => onDialogOpen({ type: 'event', event })}>
                            <PencilLine aria-hidden='true' />
                        </BarIconButton>
                        <ActionMenu
                            trigger={
                                <BarIconButton isWide label={t('event.more')}>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                            items={listActions(item)}
                        />
                    </>
                ) : undefined
            }
            status={<CalendarStatus timeZone={timeZone} />}
            actions={
                isReachable ? (
                    <BarButton tone='primary' label={t('event.writeMemo')} icon={<SquarePen />} isBusy={isWriting} onClick={() => void write()} />
                ) : undefined
            }>
            <header className='flex items-start gap-2.5 border-b border-border px-3.5 py-4'>
                <ColorSwatch className={`mt-1.5 ${getEventColor(event, groups)}`} />
                <h3 className='min-w-0 text-base leading-snug font-semibold tracking-tight wrap-anywhere'>{event.title}</h3>
            </header>
            <FactList items={listFacts()} className='border-b border-border' />
            {event.description === undefined || event.description === '' ? null : (
                <PlainText className='border-b border-border px-3.5 py-3 text-xs leading-relaxed'>{event.description}</PlainText>
            )}
            <section aria-label={t('event.memos')}>
                <SectionBar
                    title={t('event.memos')}
                    headingTag='h3'
                    count={own.length === 0 ? undefined : own.length}
                    end={
                        isReachable ? (
                            <BarIconButton label={t('event.pickMemo')} onClick={() => onDialogOpen({ type: 'connect-memo', event })}>
                                <Link2 aria-hidden='true' />
                            </BarIconButton>
                        ) : undefined
                    }
                />
                {own.length === 0 ? (
                    <p className='border-b border-border px-3.5 py-3 text-2xs leading-normal text-muted-foreground'>{t('event.noMemos')}</p>
                ) : (
                    renderPages(own, false)
                )}
            </section>
            {others.length === 0 ? null : (
                <section aria-label={t('event.memosOther')}>
                    <SectionBar title={t('event.memosOther')} headingTag='h3' count={others.length} />
                    {renderPages(others, true)}
                </section>
            )}
        </MemoPane>
    )
}
