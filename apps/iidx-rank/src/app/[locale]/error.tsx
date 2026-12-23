'use client'

import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { PageNotice } from '@features/page-notice/page-notice'

type Props = {
    error: Error
    retry: () => void
}

const ErrorPage: FC<Props> = ({ retry }) => {
    const t = useTranslations()

    return (
        <PageNotice title={t('errors.genericTitle')} description={t('errors.genericDescription')}>
            <Button variant='outline' size='sm' onClick={() => retry()}>
                {t('common.retry')}
            </Button>
        </PageNotice>
    )
}

export default ErrorPage
