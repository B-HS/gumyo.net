'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Link } from '@shared/i18n/navigation'
import { HOME_PATH } from '@shared/trip/constants/route'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => {
    const t = useTranslations()

    return (
        <main className='flex flex-1 flex-col'>
            <LoadError
                variant='page'
                headingTag='h1'
                title={t('common.errorTitle')}
                description={t('common.retryDescription')}
                retryLabel={t('common.actions.retry')}
                busyLabel={t('ui.loading')}
                onRetry={retry}
                secondaryAction={<HomeButton href={HOME_PATH} label={t('ui.goHome')} variant='outline' linkComponent={Link} />}
            />
        </main>
    )
}

export default ErrorPage
