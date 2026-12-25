'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'

export const StoragePageScrollTools: FC = () => {
    const t = useTranslations('ui')

    return <PageScrollTools goToTopLabel={t('goToTop')} />
}
