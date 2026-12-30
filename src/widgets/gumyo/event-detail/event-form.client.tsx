'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Repeat } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FC, type SubmitEvent, useEffect, useId, useRef, useState } from 'react'
import { useForm, useFormState, useWatch } from 'react-hook-form'
import { DEFAULT_EVENT_TIMES } from '@entities/hub-calendar/event-default-time.constant'
import { deleteEvent } from '@entities/hub-calendar/hub-calendar.api'
import { calendarGroupsQueryOptions, getCalendarErrorMessage, useUpdateEvent } from '@entities/hub-calendar/hub-calendar.query'
import { type CalendarEvent, toCalendarEventChanges, toCalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.type'
import {
    type CalendarEventFormValues,
    createCalendarEventFormSchema,
    type EVENT_STATUSES,
    isSameFieldValue,
} from '@entities/hub-calendar/hub-calendar.validate'
import { formatRecurrence } from '@entities/hub-calendar/recurrence-text'
import { CalendarEventFields } from '@features/calendar-event-form/calendar-event-fields'
import { EditorLayout, type EditorLayoutProps } from '@features/gumyo/editor-detail/editor-layout'
import { EditorSection } from '@features/gumyo/editor-detail/editor-section'
import { EVENT_FIELD_LABEL } from '@features/gumyo/event-label/event-field-label.constant'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { SAVE_BAR_LABELS, UNSAVED_CHANGES_LABELS } from '@shared/gumyo/constants/label'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { formatKstTime } from '@shared/lib/date'
import { QUERY_KEY } from '@shared/query/query-key'
import { ActionAlert } from '@shared/ui/action-alert'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FactList, type FactListItem } from '@shared/ui/fact-list'
import { ListRow } from '@shared/ui/list-row'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { RowList } from '@shared/ui/row-list'
import { SaveBar, type SaveStatus } from '@shared/ui/save-bar'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'

export type EventFormProps = { event: CalendarEvent; back: NonNullable<EditorLayoutProps['back']>; calendarOrigin: string }

const SAVE_KEY = 's'
const NO_VALUE = '없음'
const LINK_SECTION_TITLE = '바로 가기'

const EDITED_FIELDS = [
    'title',
    'description',
    'location',
    'isAllDay',
    'startDate',
    'endDate',
    'startTime',
    'endTime',
    'groupId',
    'color',
] as const satisfies readonly (keyof CalendarEventFormValues)[]

const EVENT_STATUS = {
    confirmed: { tone: 'success', label: '확정' },
    tentative: { tone: 'warning', label: '미정' },
    cancelled: { tone: 'neutral', label: '취소' },
} as const satisfies Record<(typeof EVENT_STATUSES)[number], StatusBadgeProps>

const toOpenedValues = (event: CalendarEvent): CalendarEventFormValues => ({
    ...toCalendarEventFormValues(event),
    ...(event.isAllDay ? DEFAULT_EVENT_TIMES : {}),
})

const createProperties = (event: CalendarEvent): FactListItem[] => [
    { id: 'recurrence', label: '반복', value: formatRecurrence(event) ?? NO_VALUE },
    {
        id: 'status',
        label: '상태',
        value: event.status ? (
            <span className='inline-flex'>
                <StatusBadge {...EVENT_STATUS[event.status]} />
            </span>
        ) : (
            NO_VALUE
        ),
    },
    { id: 'created', label: '만든 시각', value: event.createdAt ? <Timestamp value={event.createdAt} /> : NO_VALUE },
    { id: 'updated', label: '고친 시각', value: event.updatedAt ? <Timestamp value={event.updatedAt} /> : NO_VALUE },
]

/**
 * Edits one stored event and sends only what changed since `openedWith`. A save replaces `openedWith` with what was saved.
 * A newer `event` replaces it together with the input, and only while nothing is changed, so an old value never goes back to the hub.
 */
export const EventForm: FC<EventFormProps> = ({ event, back, calendarOrigin }) => {
    const formRef = useRef<HTMLFormElement>(null)

    const [openedWith, setOpenedWith] = useState(() => toOpenedValues(event))
    const [loadedValues, setLoadedValues] = useState(openedWith)
    const [seenEvent, setSeenEvent] = useState(event)
    const [hasFailed, setHasFailed] = useState(false)
    const [savedTime, setSavedTime] = useState<string>()
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const formId = useId()
    const router = useRouter()
    const { data: groups = [] } = useQuery(calendarGroupsQueryOptions())
    const { control, handleSubmit, reset } = useForm<CalendarEventFormValues>({
        resolver: zodResolver(createCalendarEventFormSchema(openedWith)),
        defaultValues: openedWith,
    })
    const current = useWatch({ control })
    const { errors } = useFormState({ control })
    const { mutateAsync: updateEvent, isPending: isSaving } = useUpdateEvent()
    const remove = useConsoleMutation({
        mutationFn: () => deleteEvent(event.id),
        invalidate: [QUERY_KEY.HUB_CALENDAR.ALL],
        refetchType: 'none',
        successMessage: '일정을 삭제했습니다.',
        toErrorMessage: (error) => `일정을 삭제하지 못했습니다. ${getCalendarErrorMessage(error)}`,
        onSuccess: () => router.replace(back.href),
    })

    const isRecurring = event.rrule !== undefined
    const isDirty = EDITED_FIELDS.some((field) => !isSameFieldValue(openedWith[field], current[field]))
    const isRemoving = remove.isPending || remove.isSuccess

    if (event !== seenEvent && !isSaving) {
        setSeenEvent(event)
        if (!isDirty) {
            const latestValues = toOpenedValues(event)
            setOpenedWith(latestValues)
            setLoadedValues(latestValues)
        }
    }

    const save = async (values: CalendarEventFormValues) => {
        try {
            await updateEvent({ id: event.id, changes: toCalendarEventChanges(openedWith, values) })
        } catch {
            setHasFailed(true)
            return
        }

        setOpenedWith(values)
        setHasFailed(false)
        setSavedTime(formatKstTime(new Date().toISOString()))
    }

    const handleSubmitEvent = (submitEvent: SubmitEvent<HTMLFormElement>) => {
        submitEvent.preventDefault()
        if (isDirty && !isSaving && !isRemoving) void handleSubmit(save)()
    }

    const handleReset = () => {
        reset(openedWith)
        setHasFailed(false)
    }

    const handleDelete = async () => {
        try {
            await remove.mutateAsync()
            return true
        } catch {
            return false
        }
    }

    const getStatus = (): SaveStatus => {
        if (isSaving) return 'saving'
        if (!isDirty) return savedTime ? 'saved' : 'clean'
        if (Object.keys(errors).length > 0) return 'invalid'
        return hasFailed ? 'failed' : 'dirty'
    }

    useEffect(() => reset(loadedValues), [loadedValues, reset])

    useKeyboardShortcut([
        {
            key: SAVE_KEY,
            hasModifier: true,
            isAllowedInEditable: true,
            isIgnoredInOverlay: true,
            onTrigger: () => formRef.current?.requestSubmit(),
        },
    ])

    return (
        <EditorLayout
            back={back}
            title={openedWith.title}
            properties={
                <>
                    <Section title='속성' variant='rail' className='bg-sidebar'>
                        <FactList variant='rail' items={createProperties(event)} />
                    </Section>
                    <Section title={LINK_SECTION_TITLE} variant='rail' className='bg-sidebar'>
                        <RowList label={LINK_SECTION_TITLE} hasClosingLine={false} listClassName='bg-sidebar'>
                            <ListRow
                                title='BCalendar 에서 열기'
                                href={calendarOrigin}
                                isExternal
                                trailing={<ExternalLink aria-hidden='true' className='size-3.5' />}
                            />
                        </RowList>
                    </Section>
                    <RecordActions
                        items={[
                            {
                                id: 'delete',
                                label: '일정 삭제',
                                buttonLabel: '삭제',
                                isDestructive: true,
                                isDisabled: isSaving || isRemoving,
                                onAction: () => setIsDeleteOpen(true),
                            },
                        ]}
                    />
                </>
            }
            saveBar={
                <SaveBar
                    status={getStatus()}
                    labels={SAVE_BAR_LABELS}
                    savedTime={savedTime}
                    formId={formId}
                    hasShortcut
                    isLocked={isRemoving}
                    onReset={handleReset}
                />
            }>
            {isRecurring ? (
                <div className='shrink-0 border-b border-border bg-background p-3.5'>
                    <ActionAlert variant='info' icon={<Repeat />} description='모든 회차에 적용됩니다. 한 회차만 고치려면 BCalendar 를 쓰세요.' />
                </div>
            ) : null}
            <form
                ref={formRef}
                id={formId}
                noValidate
                onSubmit={handleSubmitEvent}
                onKeyDown={preventComposingEnter}
                className='flex min-w-0 flex-col'>
                <EditorSection title='일정'>
                    <CalendarEventFields control={control} groups={groups} labels={EVENT_FIELD_LABEL} />
                </EditorSection>
            </form>
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={isRecurring ? '반복 일정을 모두 삭제할까요?' : '일정을 삭제할까요?'}
                description={`${openedWith.title} · ${isRecurring ? '모든 회차가 삭제되고 되돌릴 수 없습니다.' : '삭제한 일정은 되돌릴 수 없습니다.'}`}
                cancelLabel='취소'
                confirmLabel='삭제'
                pendingLabel='삭제 중'
                onConfirm={handleDelete}
            />
            <UnsavedChangesGuard isDirty={isDirty && !remove.isSuccess} labels={UNSAVED_CHANGES_LABELS} isHistoryGuarded />
        </EditorLayout>
    )
}
