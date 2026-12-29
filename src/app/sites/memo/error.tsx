'use client'

import { House } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { type FC, useEffect } from 'react'
import { Button } from '@sharpening/core/components/button'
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
                secondaryAction={
                    <Button asChild variant='outline' size='sm'>
                        <Link href='/'>
                            <House aria-hidden='true' />
                            {t('ui.goHome')}
                        </Link>
                    </Button>
                }
            />
        </main>
    )
}

export default ErrorPage
