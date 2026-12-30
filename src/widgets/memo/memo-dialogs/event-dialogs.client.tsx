'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { DEFAULT_EVENT_TIMES } from '@entities/hub-calendar/event-default-time.constant'
import {
    type CalendarEventChanges,
    type CalendarOccurrence,
    toCalendarEventChanges,
    toCalendarEventFormValues,
} from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarEventFormValues, RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { CalendarEventFields } from '@features/calendar-event-form/calendar-event-fields'
import { ScopeField } from '@features/memo/calendar/scope-field'
import { useEventGroups } from '@features/memo/calendar/use-calendar-items'
import { useConnectionCommands } from '@features/memo/connection/use-connection-commands'
import { useEventCommands } from '@features/memo/calendar/use-event-commands'
import { useEventLabels } from '@features/memo/calendar/use-event-labels'
import { useEventResolver } from '@features/memo/calendar/use-event-resolver'
import { openHref } from '@features/memo/memo-link/open-href'
import { addDaysToDateOnly, countDaysBetweenDateOnly } from '@shared/lib/date-only'
import { createEventHref, createListHref } from '@shared/memo/lib/memo-route'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { DialogForm } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type EventFormProps = {
    openedWith: CalendarEventFormValues
    isNew: boolean
    isRecurring: boolean
    isPending: boolean
    onSubmit: (values: CalendarEventFormValues, scope: RecurrenceScope) => void
}

type DialogProps = { onOpenChange: (isOpen: boolean) => void }

const DEFAULT_SCOPE = 'one'
const EVENT_PARAM = 'event'

/** Whether the screen shows this event. */
const isEventOpen = ({ id }: CalendarOccurrence) => new URLSearchParams(window.location.search).get(EVENT_PARAM) === id

const EventForm: FC<EventFormProps> = ({ openedWith, isNew, isRecurring, isPending, onSubmit }) => {
    const [scope, setScope] = useState<RecurrenceScope>(DEFAULT_SCOPE)

    const t = useTranslations('memo')
    const groups = useEventGroups()
    const labels = useEventLabels()
    const resolver = useEventResolver(isNew ? undefined : openedWith)
    const { control, handleSubmit } = useForm<CalendarEventFormValues>({ resolver, defaultValues: openedWith })

    return (
        <DialogForm
            canSubmit
            submitLabel={t('event.save')}
            cancelLabel={t('cancel')}
            isPending={isPending}
            onSubmit={handleSubmit((values) => onSubmit(values, scope))}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <CalendarEventFields control={control} groups={groups} labels={labels} />
                {isRecurring ? <ScopeField value={scope} onChange={setScope} /> : null}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Makes an event, and connects it to the memo that it was made for. */
export const NewEventDialog: FC<DialogProps & { day: string; page: MemoPage | null }> = ({ day, page, onOpenChange }) => {
    const initialFocusRef = useRef<HTMLElement>(null)
    const [openedWith] = useState<CalendarEventFormValues>(() => ({
        title: page?.title ?? '',
        description: '',
        location: '',
        isAllDay: true,
        startDate: day,
        endDate: day,
        ...DEFAULT_EVENT_TIMES,
        groupId: null,
    }))

    const t = useTranslations('memo')
    const { create } = useEventCommands()
    const { connect } = useConnectionCommands()

    const save = async (values: CalendarEventFormValues) => {
        const event = await create(values)
        if (event === null) return false
        if (page === null) openHref(createEventHref(event.id, event.startDate))
        else await connect(page.id, { kind: 'event', uid: event.id, occurrenceDate: null })
        return true
    }

    return (
        <SubmitDialog slot='event-dialog' open title={t('event.create')} initialFocusRef={initialFocusRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <EventForm openedWith={openedWith} isNew isRecurring={false} isPending={isPending} onSubmit={(values) => submit(save(values))} />
            )}
        </SubmitDialog>
    )
}

/** Changes an event. For one that repeats it also asks how much of it. */
export const EventDialog: FC<DialogProps & { event: CalendarOccurrence }> = ({ event, onOpenChange }) => {
    const initialFocusRef = useRef<HTMLElement>(null)
    const [openedWith] = useState<CalendarEventFormValues>(() => toCalendarEventFormValues(event))

    const t = useTranslations('memo')
    const { change } = useEventCommands()

    const save = async (values: CalendarEventFormValues, scope: RecurrenceScope) => {
        const changes = toCalendarEventChanges(openedWith, values)
        if (Object.keys(changes).length === 0) return true
        const isShown = isEventOpen(event)
        const saved = await change(event, changes, scope)
        if (saved === null) return false
        /** The answer to a change of the whole event has the day of its first time. */
        const moved = countDaysBetweenDateOnly(event.startDate, values.startDate)
        const date = event.rrule === undefined || scope !== 'all' ? saved.startDate : addDaysToDateOnly(event.occurrenceDate, moved)
        if (isShown) openHref(createEventHref(saved.id, date), 'replaceState')
        return true
    }

    return (
        <SubmitDialog slot='event-dialog' open title={t('event.edit')} initialFocusRef={initialFocusRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <EventForm
                    openedWith={openedWith}
                    isNew={false}
                    isRecurring={event.rrule !== undefined}
                    isPending={isPending}
                    onSubmit={(values, scope) => submit(save(values, scope))}
                />
            )}
        </SubmitDialog>
    )
}

/** Asks how much of an event that repeats goes to another day. */
export const MoveEventDialog: FC<DialogProps & { event: CalendarOccurrence; changes: CalendarEventChanges }> = ({ event, changes, onOpenChange }) => {
    const [scope, setScope] = useState<RecurrenceScope>(DEFAULT_SCOPE)

    const t = useTranslations('memo')
    const { change } = useEventCommands()

    return (
        <ConfirmDialog
            open
            title={t('event.move')}
            description={<span className='wrap-anywhere'>{event.title}</span>}
            cancelLabel={t('cancel')}
            confirmLabel={t('event.move')}
            isDestructive={false}
            onConfirm={async () => (await change(event, changes, scope)) !== null}
            onOpenChange={onOpenChange}>
            <ScopeField value={scope} onChange={setScope} />
        </ConfirmDialog>
    )
}

export const RemoveEventDialog: FC<DialogProps & { event: CalendarOccurrence }> = ({ event, onOpenChange }) => {
    const [scope, setScope] = useState<RecurrenceScope>(DEFAULT_SCOPE)

    const t = useTranslations('memo')
    const { remove } = useEventCommands()

    const confirm = async () => {
        const isShown = isEventOpen(event)
        const isRemoved = await remove(event, scope)
        if (isRemoved && isShown) openHref(createListHref({ type: 'calendar', day: event.startDate, event: null }), 'replaceState')
        return isRemoved
    }

    return (
        <ConfirmDialog
            open
            title={t('event.remove')}
            description={<span className='wrap-anywhere'>{t('event.removeText', { title: event.title })}</span>}
            cancelLabel={t('cancel')}
            confirmLabel={t('remove')}
            onConfirm={confirm}
            onOpenChange={onOpenChange}>
            {event.rrule === undefined ? undefined : <ScopeField value={scope} onChange={setScope} />}
        </ConfirmDialog>
    )
}
