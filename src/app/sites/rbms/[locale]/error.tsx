'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Link } from '@shared/i18n/navigation'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'

type ErrorPageProps = { retry: () => void }

const ErrorPage: FC<ErrorPageProps> = ({ retry }) => {
    const t = useTranslations()

    return (
        <main className='flex min-h-dvh flex-col'>
            <LoadError
                variant='page'
                headingTag='h1'
                title={t('pages.route.error.heading')}
                description={t('pages.route.error.description')}
                retryLabel={t('pages.shared.retry')}
                busyLabel={t('ui.loading')}
                onRetry={retry}
                secondaryAction={<HomeButton label={t('ui.goHome')} variant='outline' linkComponent={Link} />}
            />
        </main>
    )
}

export default ErrorPage
