'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { mailSyncStatusListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import type { MailboxSyncStatus } from '@entities/mailbox/mailbox-sync.schema'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const POLLING_INTERVAL_MS = 5000

const isRunning = ({ lastSyncStatus, historicalSync }: MailboxSyncStatus) => lastSyncStatus === 'running' || historicalSync?.status === 'running'

/** Reads the state of the own accounts, repeatedly while one of them is busy. The records are read again when one is done. */
export const useOwnSyncStatuses = () => {
    const runningIdsRef = useRef('')

    const queryClient = useQueryClient()
    const { data: statuses } = useQuery({
        ...mailSyncStatusListQueryOptions(),
        refetchInterval: ({ state }) => (state.data?.some(isRunning) ? POLLING_INTERVAL_MS : false),
    })

    const runningIds = (statuses ?? [])
        .filter(isRunning)
        .map(({ accountId }) => accountId)
        .join()

    useEffect(() => {
        if (runningIdsRef.current !== '' && runningIdsRef.current !== runningIds)
            void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.ALL })
        runningIdsRef.current = runningIds
    }, [queryClient, runningIds])

    return statuses
}
