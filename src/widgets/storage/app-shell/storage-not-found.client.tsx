'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const StorageNotFound: FC = () => {
    const t = useTranslations()

    return (
        <main className='flex flex-1 flex-col'>
            <NotFoundNotice title={t('notFoundTitle')} description={t('notFoundDescription')}>
                <HomeButton label={t('ui.goHome')} />
            </NotFoundNotice>
        </main>
    )
}
