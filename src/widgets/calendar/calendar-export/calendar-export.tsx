'use client'

import type { FC } from 'react'
import { useOrCreateCalendarSubscription } from '@entities/hub-calendar/hub-calendar.query'
import { ExportSection, type ExportSectionState } from '@features/calendar/sidebar/export-section'

export const CalendarExport: FC = () => {
    const { data: subscription, isError, refetch } = useOrCreateCalendarSubscription()

    const getState = (): ExportSectionState => {
        if (subscription) return { status: 'ready', subscription }
        return isError ? { status: 'error', onRetry: refetch } : { status: 'loading' }
    }

    return <ExportSection state={getState()} />
}
