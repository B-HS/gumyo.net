'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** The wrapped keys of the locked memos. They are read when they are first needed, and `keyId` is one that has to be among them. */
export const useVaultKeys = (keyId: string | null = null) => {
    const store = useMemoStore()
    const { keys } = useMemoState().vault
    const isMissing = keys === null || (keyId !== null && !keys.some(({ id }) => id === keyId))
    const { isError, isSuccess, refetch } = useQuery({
        queryKey: MEMO_QUERY_KEY.VAULT(keyId),
        queryFn: async () => {
            await store.vault.load()
            return true
        },
        enabled: isMissing,
        /** Without a connection this device still has the keys. */
        networkMode: 'always',
        gcTime: 0,
        retry: false,
    })

    return { keys, isMissing, isFailed: isMissing && (isError || isSuccess), retry: () => void refetch() }
}
