'use client'

import type { FC } from 'react'
import { Toaster } from '@sharpening/core/components/toast'
import { useTranslations } from 'next-intl'

export const AppToaster: FC = () => {
    const t = useTranslations()

    return <Toaster containerAriaLabel={t('common.notifications')} />
}
