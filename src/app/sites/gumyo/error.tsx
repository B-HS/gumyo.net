'use client'

import type { FC } from 'react'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { LoadError } from '@shared/ui/load-error'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <main className='flex min-h-dvh flex-col'>
        <LoadError {...LOAD_ERROR_LABELS} variant='page' headingTag='h1' onRetry={retry} />
    </main>
)

export default ErrorPage
