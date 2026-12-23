'use client'

import { type FC, useId } from 'react'
import { Alert, AlertDescription } from '@sharpening/core/components/alert'
import { Button } from '@sharpening/core/components/button'
import { useT } from '@shared/provider/i18n-provider'

type ErrorPageProps = {
    error: Error & { digest?: string }
    reset: () => void
}

const ErrorPage: FC<ErrorPageProps> = ({ error, reset }) => {
    const { t } = useT()
    const headingId = useId()

    return (
        <main className='grid min-h-dvh place-items-center bg-background p-4 text-foreground'>
            <section aria-labelledby={headingId} className='w-full max-w-sm border border-border bg-card'>
                <div className='flex h-10 items-center border-b border-border px-4'>
                    <h1 id={headingId} className='truncate text-sm font-semibold'>
                        {t.errorPageTitle}
                    </h1>
                </div>
                <div className='flex flex-col gap-3 p-4'>
                    <Alert variant='destructive'>
                        <AlertDescription className='wrap-anywhere'>{error.message || t.errorUnknown}</AlertDescription>
                    </Alert>
                    <Button variant='outline' size='sm' className='self-end' onClick={reset}>
                        {t.retry}
                    </Button>
                </div>
            </section>
        </main>
    )
}

export default ErrorPage
