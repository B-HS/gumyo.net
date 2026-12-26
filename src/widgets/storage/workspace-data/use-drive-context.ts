'use client'

import { useTranslations } from 'next-intl'
import type { DriveMutationContext } from '@entities/drive/drive.query'
import { useGoToLogin } from '@widgets/storage/workspace-data/use-go-to-login'

export const useDriveContext = (userId: string): DriveMutationContext => {
    const t = useTranslations()
    const goToLogin = useGoToLogin()

    return { userId, getMessage: (key, wait) => t(key, wait), onUnauthorized: goToLogin }
}
