'use client'

import { House } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const StorageNotFound: FC = () => {
    const t = useTranslations()

    return (
        <main className='flex flex-1 flex-col'>
            <NotFoundNotice title={t('notFoundTitle')} description={t('notFoundDescription')}>
                <Button asChild>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        {t('ui.goHome')}
                    </Link>
                </Button>
            </NotFoundNotice>
        </main>
    )
}
