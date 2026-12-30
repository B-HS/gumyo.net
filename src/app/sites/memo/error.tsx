'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'

type ErrorPageProps = { error: unknown; retry: () => void }

const ErrorPage: FC<ErrorPageProps> = ({ error, retry }) => {
    const t = useTranslations()

    useEffect(() => {
        console.error(error)
    }, [error])

    return (
        <main className='flex flex-1 flex-col'>
            <LoadError
                variant='page'
                headingTag='h1'
                title={t('memo.errorPageTitle')}
                description={t('memo.tryAgainLater')}
                retryLabel={t('memo.retry')}
                busyLabel={t('ui.loading')}
                onRetry={retry}
                secondaryAction={<HomeButton label={t('ui.goHome')} variant='outline' />}
            />
        </main>
    )
}

export default ErrorPage
