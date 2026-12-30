'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { calendarEventQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { RecordPending } from '@features/gumyo/record-detail/record-pending'
import { isNotFoundError } from '@shared/api/api-error'
import { EventForm } from '@widgets/gumyo/event-detail/event-form.client'

export type EventDetailProps = {
    /** `null` when the address holds no event ID. */
    eventId: string | null
    listHref: string
    calendarOrigin: string
}

const NO_EVENT_ID = ''
const LIST_LABEL = '일정 목록'
const SKELETON_ROW_COUNT = 10

/** One stored event of the visitor. A recurring event is edited as a whole. */
export const EventDetail: FC<EventDetailProps> = ({ eventId, listHref, calendarOrigin }) => {
    const { data: event, error, isFetching, refetch } = useQuery({ ...calendarEventQueryOptions(eventId ?? NO_EVENT_ID), enabled: eventId !== null })

    const isGone = eventId === null || isNotFoundError(error)
    const back = { href: listHref, label: LIST_LABEL }

    if (event && !isGone) return <EventForm key={event.id} event={event} back={back} calendarOrigin={calendarOrigin} />

    const renderNotice = () => {
        if (isGone) return <RecordMissing title='일정을 찾을 수 없습니다' listHref={listHref} listLabel={LIST_LABEL} headingTag='h2' />
        return (
            <RecordPending
                error={error}
                errorTitle='일정을 불러오지 못했습니다'
                isRetrying={isFetching}
                onRetry={refetch}
                skeletonRowCount={SKELETON_ROW_COUNT}
            />
        )
    }

    return (
        <PageFrame back={back} title='일정'>
            {renderNotice()}
        </PageFrame>
    )
}
