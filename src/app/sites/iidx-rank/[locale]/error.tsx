'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { PageNotice } from '@shared/ui/page-notice'
import { RetryButton } from '@shared/ui/retry-button'

type ErrorPageProps = { retry: () => void }

const ErrorPage: FC<ErrorPageProps> = ({ retry }) => {
    const t = useTranslations()

    return (
        <main className='flex min-h-dvh flex-col'>
            <PageNotice role='alert' title={t('errors.genericTitle')} description={t('errors.genericDescription')}>
                <RetryButton label={t('common.retry')} busyLabel={t('ui.loading')} onRetry={retry} />
            </PageNotice>
        </main>
    )
}

export default ErrorPage
