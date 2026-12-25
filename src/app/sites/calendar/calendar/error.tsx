'use client'

import type { FC } from 'react'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { LoadError } from '@shared/ui/load-error'

const { dataLoadError, retry: retryLabel } = CALENDAR_MESSAGES.common

const CalendarErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <main className='flex min-h-dvh flex-col'>
        <LoadError variant='page' headingTag='h1' title={dataLoadError} retryLabel={retryLabel} onRetry={retry} />
    </main>
)

export default CalendarErrorPage
