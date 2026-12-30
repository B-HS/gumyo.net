'use client'

import type { FC } from 'react'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <main className='flex min-h-dvh flex-col'>
        <LoadError
            variant='page'
            headingTag='h1'
            title='Something went wrong'
            description='Reload the studio. Changes you have not exported are lost.'
            retryLabel='Try again'
            busyLabel='Loading'
            onRetry={retry}
            secondaryAction={<HomeButton label='Go home' variant='outline' linkComponent='a' />}
        />
    </main>
)

export default ErrorPage
