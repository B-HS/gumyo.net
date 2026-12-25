'use client'

import { House } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { HOME_PATH } from '@shared/trip/constants/route'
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
                onRetry={retry}
                secondaryAction={
                    <Button asChild variant='outline' size='sm'>
                        <Link href={HOME_PATH}>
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
