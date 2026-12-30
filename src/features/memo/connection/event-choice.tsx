'use client'

import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DialogFooter } from '@sharpening/core/components/dialog'
import { getEventList } from '@entities/hub-calendar/hub-calendar.api'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import { CalendarQuestion } from '@features/memo/calendar/calendar-question'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { useEvents } from '@features/memo/calendar/use-calendar-items'
import { useItemText } from '@features/memo/calendar/use-item-text'
import { useDebounce } from '@shared/hooks/use-debounce'
import { addDaysToDateOnly, getTodayDateOnly } from '@shared/lib/date-only'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { ChoiceList } from '@shared/ui/choice-list'

type EventChoiceProps = {
    isDisabled: boolean
    onChoose: (target: ConnectionTarget) => void
    onNew: (day: string) => void
    onCancel: () => void
}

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

/** The events of the calendar. Without words they are those around today. */
export const EventChoice: FC<EventChoiceProps> = ({ isDisabled, onChoose, onNew, onCancel }) => {
    const [text, setText] = useState('')

    const t = useTranslations('memo')
    const { isOn, timeZone } = useCalendarUse()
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

    const choose = (id: string) => {
        const event = found.find((other) => other.id === id)
        if (event !== undefined) onChoose({ kind: 'event', uid: event.uid, occurrenceDate: event.occurrenceDate })
    }

    return (
        <>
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
                    isDisabled={isDisabled}
                    onChoose={choose}
                />
            ) : null}
            <DialogFooter>
                <Button type='button' variant='ghost' size='sm' onClick={onCancel}>
                    {t('cancel')}
                </Button>
                {isOn ? (
                    <Button type='button' size='sm' variant='outline' onClick={() => onNew(today)}>
                        <Plus aria-hidden='true' />
                        {t('connection.eventNew')}
                    </Button>
                ) : null}
            </DialogFooter>
        </>
    )
}
