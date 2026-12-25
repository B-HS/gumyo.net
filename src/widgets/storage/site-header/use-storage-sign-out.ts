'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import { useSignOut } from '@entities/auth/use-sign-out'
import { QUERY_KEY } from '@shared/query/query-key'
import { LOGIN_PATH } from '@shared/storage/constants/site'

const VIEWER_QUERY_KEYS = [QUERY_KEY.VIEWER.ALL, QUERY_KEY.DRIVE.ALL]

export const useStorageSignOut = () => {
    const t = useTranslations()

    return useSignOut({
        client: authClient,
        viewerQueryKeys: VIEWER_QUERY_KEYS,
        onSignedOut: () => window.location.replace(LOGIN_PATH),
        onError: () => toast.error(t('signOutFailed')),
    })
}
