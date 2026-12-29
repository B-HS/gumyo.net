'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import { useSignOut } from '@entities/auth/use-sign-out'
import { LOCAL_MODEL_KEY } from '@entities/memo/ask/local-model'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { forgetPush } from '@features/memo/push/push-subscription'
import { removeStoredValue } from '@shared/hooks/use-stored-value'
import { LOGIN_PATH } from '@shared/memo/constants/site'
import { forgetShell } from '@shared/memo/lib/forget-shell'
import { QUERY_KEY } from '@shared/query/query-key'

const VIEWER_QUERY_KEYS = [QUERY_KEY.VIEWER.ALL]

/** Signs out and deletes the memos of the user from this device. */
export const useMemoSignOut = () => {
    const t = useTranslations('memo')
    const store = useMemoStore()

    const leave = async () => {
        removeStoredValue(LOCAL_MODEL_KEY)
        try {
            await Promise.all([store.forget(), forgetShell(), forgetPush()])
        } catch (error) {
            console.error('[memo] 기기에 둔 메모를 지우지 못했다', error)
        }
        window.location.replace(LOGIN_PATH)
    }

    return useSignOut({
        client: authClient,
        viewerQueryKeys: VIEWER_QUERY_KEYS,
        onSignedOut: () => void leave(),
        onError: () => toast.error(t('signOutFailed')),
    })
}
