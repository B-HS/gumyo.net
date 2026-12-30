'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import { useSignOut } from '@entities/auth/use-sign-out'
import { HUB_VIEWER_QUERY_KEYS } from '@shared/query/hub-viewer-query-keys.constant'
import { LOGIN_PATH } from '@shared/storage/constants/site'

export const useStorageSignOut = () => {
    const t = useTranslations()

    return useSignOut({
        client: authClient,
        viewerQueryKeys: HUB_VIEWER_QUERY_KEYS,
        onSignedOut: () => window.location.replace(LOGIN_PATH),
        onError: () => toast.error(t('signOutFailed')),
    })
}
