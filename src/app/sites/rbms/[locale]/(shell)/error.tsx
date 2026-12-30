'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'

type ShellErrorPageProps = { retry: () => void }

const ShellErrorPage: FC<ShellErrorPageProps> = ({ retry }) => {
    const t = useTranslations()

    return (
        <PageFrame title={t('pages.route.error.title')}>
            <LoadError
                variant='page'
                title={t('pages.route.error.heading')}
                description={t('pages.route.error.description')}
                retryLabel={t('pages.shared.retry')}
                busyLabel={t('ui.loading')}
                onRetry={retry}
                secondaryAction={<HomeButton label={t('ui.goHome')} variant='outline' linkComponent={Link} />}
            />
        </PageFrame>
    )
}

export default ShellErrorPage
