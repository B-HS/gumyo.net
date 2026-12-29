'use client'

import { useQuery } from '@tanstack/react-query'
import { CalendarDays, FileText, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { getEventList } from '@entities/hub-calendar/hub-calendar.api'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { listPages } from '@entities/memo/page/page-list'
import { findFolderOf } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { CalendarQuestion } from '@features/memo/calendar/calendar-question'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { useEvents } from '@features/memo/calendar/use-calendar-items'
import { useConnectionCommands } from '@features/memo/calendar/use-connection-commands'
import { useItemText } from '@features/memo/calendar/use-item-text'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useDebounce } from '@shared/hooks/use-debounce'
import { addDaysToDateOnly, getTodayDateOnly } from '@shared/lib/date-only'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { ChoiceList } from '@widgets/memo/memo-dialogs/choice-list'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type DialogProps = { onOpenChange: (isOpen: boolean) => void }

type FoundEvent = Pick<CalendarOccurrence, 'title' | 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'isAllDay'> & {
    id: string
    uid: string
    occurrenceDate: string | null
}

const CHOICE_LIMIT = 30
const QUERY_DELAY_MS = 250
const DAYS_BACK = 7
const DAYS_AHEAD = 30

const sortByStart = (events: readonly CalendarOccurrence[]) =>
    events.toSorted((left, right) => (`${left.startDate} ${left.startTime ?? ''}` < `${right.startDate} ${right.startTime ?? ''}` ? -1 : 1))

const ConnectionDialog: FC<PropsWithChildren<DialogProps & { title: string; description: string }>> = ({
    title,
    description,
    onOpenChange,
    children,
}) => (
    <Dialog open onOpenChange={onOpenChange}>
        <DialogContent data-slot='connection-dialog'>
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            {children}
        </DialogContent>
    </Dialog>
)

/** Finds a memo for an event. */
export const ConnectMemoDialog: FC<DialogProps & { event: CalendarOccurrence }> = ({ event, onOpenChange }) => {
    const [text, setText] = useState('')
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const { connect } = useConnectionCommands()

    const words = text.trim().toLocaleLowerCase()
    const found = listPages(pages, { type: 'all' })
        .filter((page) => getName(page).toLocaleLowerCase().includes(words))
        .slice(0, CHOICE_LIMIT)

    const describe = (page: MemoPage) => {
        const folder = findFolderOf(pages, page)
        return folder === null ? '' : getName(folder)
    }

    const choose = async (pageId: string) => {
        setIsPending(true)
        const occurrenceDate = event.rrule === undefined ? null : event.occurrenceDate
        const isDone = await connect(pageId, { kind: 'event', uid: event.id, occurrenceDate })
        setIsPending(false)
        if (isDone) onOpenChange(false)
    }

    return (
        <ConnectionDialog title={t('event.pickMemo')} description={t('event.pickMemoHint')} onOpenChange={onOpenChange}>
            <ChoiceList
                label={t('event.pickMemoSearch')}
                text={text}
                onTextChange={setText}
                choices={found.map((page) => ({ id: page.id, title: getName(page), detail: describe(page), icon: <FileText aria-hidden='true' /> }))}
                isLoading={false}
                emptyText={t('connection.memoNone')}
                isDisabled={isPending}
                onChoose={(id) => void choose(id)}
            />
        </ConnectionDialog>
    )
}

/** Finds an event for a memo. Without words it offers those around today. */
export const ConnectEventDialog: FC<DialogProps & { page: MemoPage; onDialogOpen: (dialog: MemoDialog) => void }> = ({
    page,
    onOpenChange,
    onDialogOpen,
}) => {
    const [text, setText] = useState('')
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { isOn, timeZone } = useCalendarUse()
    const { connect } = useConnectionCommands()
    const { formatDays, formatTimes } = useItemText()
    const words = useDebounce(text.trim(), QUERY_DELAY_MS)

    const today = getTodayDateOnly(timeZone)
    const near = useEvents({ from: addDaysToDateOnly(today, -DAYS_BACK), to: addDaysToDateOnly(today, DAYS_AHEAD) })
    const search = useQuery({
        queryKey: MEMO_QUERY_KEY.EVENT_SEARCH(words),
        queryFn: () => getEventList({ q: words, limit: CHOICE_LIMIT, sort: 'start', order: 'desc' }),
        enabled: isOn && words !== '',
        retry: false,
    })

    /** Of one that repeats a search finds only the whole, so the next of its times is meant. */
    const found: readonly FoundEvent[] =
        words === ''
            ? sortByStart(near.data ?? []).map((event) => ({
                  ...event,
                  id: event.occurrenceId,
                  uid: event.id,
                  occurrenceDate: event.rrule === undefined ? null : event.occurrenceDate,
              }))
            : (search.data?.data ?? []).map((event) => ({
                  ...event,
                  uid: event.id,
                  occurrenceDate: event.rrule === undefined ? null : event.nextOccurrence,
                  startDate: event.rrule === undefined ? event.startDate : (event.nextOccurrence ?? event.startDate),
                  endDate: event.rrule === undefined ? event.endDate : (event.nextOccurrence ?? event.endDate),
              }))

    const choose = async (id: string) => {
        const event = found.find((other) => other.id === id)
        if (event === undefined) return
        setIsPending(true)
        const isDone = await connect(page.id, { kind: 'event', uid: event.uid, occurrenceDate: event.occurrenceDate })
        setIsPending(false)
        if (isDone) onOpenChange(false)
    }

    return (
        <ConnectionDialog title={t('connection.event')} description={t('connection.eventHint')} onOpenChange={onOpenChange}>
            <CalendarQuestion />
            {isOn ? (
                <ChoiceList
                    label={t('connection.eventSearch')}
                    text={text}
                    onTextChange={setText}
                    choices={found.slice(0, CHOICE_LIMIT).map((event) => ({
                        id: event.id,
                        title: event.title,
                        detail: `${formatDays(event.startDate, event.endDate, { dateStyle: 'medium' })}, ${formatTimes(event)}`,
                        icon: <CalendarDays aria-hidden='true' />,
                    }))}
                    isLoading={words === '' ? near.isPending : search.isPending}
                    emptyText={t('connection.eventNone')}
                    isDisabled={isPending}
                    onChoose={(id) => void choose(id)}
                />
            ) : null}
            <DialogFooter>
                <Button type='button' variant='ghost' size='sm' onClick={() => onOpenChange(false)}>
                    {t('cancel')}
                </Button>
                {isOn ? (
                    <Button type='button' size='sm' variant='outline' onClick={() => onDialogOpen({ type: 'new-event', day: today, page })}>
                        <Plus aria-hidden='true' />
                        {t('connection.eventNew')}
                    </Button>
                ) : null}
            </DialogFooter>
        </ConnectionDialog>
    )
}
