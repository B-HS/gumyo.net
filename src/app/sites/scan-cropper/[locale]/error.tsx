'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'
import { ScanCropperHeader } from '@widgets/scan-cropper/site-header/site-header'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => {
    const t = useTranslations()
    const locale = useLocale()

    return (
        <>
            <ScanCropperHeader />
            <main className='flex min-h-viewport-body flex-col'>
                <LoadError
                    variant='page'
                    headingTag='h1'
                    title={t('pageError.title')}
                    description={t('pageError.description')}
                    retryLabel={t('pageError.retry')}
                    busyLabel={t('ui.loading')}
                    onRetry={retry}
                    secondaryAction={
                        <HomeButton href={getLocalizedPath('scan-cropper', '/', locale)} label={t('ui.goHome')} variant='outline' linkComponent='a' />
                    }
                />
            </main>
        </>
    )
}

export default ErrorPage
