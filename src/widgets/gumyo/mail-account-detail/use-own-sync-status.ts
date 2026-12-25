'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { mailSyncStatusQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const SYNCED_KEYS = [CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL, CONSOLE_QUERY_KEY.MAIL_FOLDERS.ALL, CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.ALL]

/** Reads how one own account was synchronized. When a running synchronization ends, what it changed is read again. */
export const useOwnSyncStatus = (accountId: number) => {
    const wasRunningRef = useRef(false)

    const queryClient = useQueryClient()
    const { data: status } = useQuery(mailSyncStatusQueryOptions(accountId))

    const isRunning = status?.lastSyncStatus === 'running'

    useEffect(() => {
        if (wasRunningRef.current && !isRunning) SYNCED_KEYS.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }))
        wasRunningRef.current = isRunning
    }, [queryClient, isRunning])

    return status
}
