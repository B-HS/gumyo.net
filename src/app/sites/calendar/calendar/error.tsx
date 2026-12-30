'use client'

import type { FC } from 'react'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'

const { dataLoadError, retry: retryLabel, loading } = CALENDAR_MESSAGES.common

const CalendarErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <main className='flex min-h-dvh flex-col'>
        <LoadError
            variant='page'
            headingTag='h1'
            title={dataLoadError}
            retryLabel={retryLabel}
            busyLabel={loading}
            onRetry={retry}
            secondaryAction={<HomeButton label='홈으로' variant='outline' />}
        />
    </main>
)

export default CalendarErrorPage
