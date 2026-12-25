'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { LoadError } from '@shared/ui/load-error'

type ShellErrorPageProps = { retry: () => void }

const ShellErrorPage: FC<ShellErrorPageProps> = ({ retry }) => {
    const t = useTranslations()

    return (
        <PageFrame title={t('errors.pageTitle')}>
            <LoadError
                variant='page'
                title={t('errors.genericTitle')}
                description={t('errors.genericDescription')}
                retryLabel={t('common.retry')}
                busyLabel={t('ui.loading')}
                onRetry={retry}
            />
        </PageFrame>
    )
}

export default ShellErrorPage
