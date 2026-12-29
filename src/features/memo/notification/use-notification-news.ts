'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** Reads the notifications again when the hub tells of a new one, or of one that was read on another device. */
export const useNotificationNews = () => {
    const { listenNotifications } = useMemoStore()
    const queryClient = useQueryClient()

    useEffect(
        () =>
            listenNotifications(() => {
                void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.NOTIFICATIONS })
                void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.SCHEDULES })
            }),
        [listenNotifications, queryClient],
    )
}
