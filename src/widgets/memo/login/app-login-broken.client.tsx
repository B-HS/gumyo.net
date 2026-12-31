'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

/** For an address that no app has made. */
export const AppLoginBroken: FC = () => {
    const t = useTranslations('memo.appLogin')

    return <NotFoundNotice title={t('brokenTitle')} description={t('brokenDescription')} />
}
