'use client'

import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { LoadError } from '@shared/ui/load-error'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <main className='flex min-h-dvh flex-col'>
        <LoadError
            variant='page'
            headingTag='h1'
            title='Something went wrong'
            description='Reload the studio. Changes you have not exported are lost.'
            retryLabel='Try again'
            onRetry={retry}
            secondaryAction={
                <Button asChild variant='ghost' size='sm'>
                    <a href='/'>Go home</a>
                </Button>
            }
        />
    </main>
)

export default ErrorPage
