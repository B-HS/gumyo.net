'use client'

import { House } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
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
                    onRetry={retry}
                    secondaryAction={
                        <Button asChild variant='outline' size='sm'>
                            <a href={getLocalizedPath('scan-cropper', '/', locale)}>
                                <House aria-hidden='true' />
                                {t('ui.goHome')}
                            </a>
                        </Button>
                    }
                />
            </main>
        </>
    )
}

export default ErrorPage
