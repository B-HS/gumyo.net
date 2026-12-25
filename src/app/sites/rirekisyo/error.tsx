'use client'

import type { FC } from 'react'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { LoadError } from '@shared/ui/load-error'

const { errorTitle, errorDescription, retry: retryLabel } = RIREKISYO_MESSAGES.common

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <main className='flex min-h-dvh flex-col'>
        <LoadError variant='page' headingTag='h1' title={errorTitle} description={errorDescription} retryLabel={retryLabel} onRetry={retry} />
    </main>
)

export default ErrorPage
