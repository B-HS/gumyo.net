'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { QUERY_KEY } from '@shared/query/query-key'

/** Reads the calendar again when it was changed in any app, and what a page is connected to when that has changed. */
export const useEventNews = () => {
    const { listenConnections } = useMemoStore()
    const queryClient = useQueryClient()

    useEffect(
        () =>
            listenConnections((event) => {
                if (event.type === 'calendar') void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.CALENDAR })
                void queryClient.invalidateQueries({ queryKey: QUERY_KEY.HUB_MEMO.CONNECTIONS })
            }),
        [listenConnections, queryClient],
    )
}
