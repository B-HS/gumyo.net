'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const MemoNotFound: FC = () => {
    const t = useTranslations()

    return (
        <NotFoundNotice title={t('memo.lostTitle')} description={t('memo.lostDescription')}>
            <HomeButton label={t('ui.goHome')} />
        </NotFoundNotice>
    )
}
