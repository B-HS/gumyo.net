'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LoadError } from '@shared/ui/load-error'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => {
    const t = useTranslations()

    return (
        <main className='flex min-h-dvh flex-col'>
            <LoadError
                variant='page'
                headingTag='h1'
                title={t('common.error')}
                description={t('mail.loadErrorDesc')}
                retryLabel={t('mail.retry')}
                onRetry={retry}
            />
        </main>
    )
}

export default ErrorPage
