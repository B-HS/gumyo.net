'use client'

import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from 'react'
import { fetchMailboxHistory } from '@entities/mailbox/fetch-mailbox-history'
import { mailboxSyncStatusQueryOptions, useSyncMailbox, useSyncMailboxHistory } from '@entities/mailbox/mailbox-sync.query'
import type { MailboxHistoryBatch } from '@entities/mailbox/mailbox-sync.schema'
import { type ApiError, isApiError } from '@shared/api/api-error'
import { createListeners } from '@shared/lib/create-listeners'
import { QUERY_KEY } from '@shared/query/query-key'

export type HistoricalSyncState = 'idle' | 'syncing' | 'completed' | 'error'

/** `message` is the text sent by the server, or empty when there is none. */
export type HistoricalSyncError =
    { code: 'stalled' } | { code: 'batch-limit' } | { code: 'failed'; reason: Pick<ApiError, 'code' | 'message' | 'details'> | null }

type AccountHistoricalSync = {
    state: HistoricalSyncState
    progress: { synced: number; totalEstimate: number }
    error: HistoricalSyncError | null
}

type SyncLoop = {
    abortSignal: { isAborted: boolean }
    done: Promise<void>
}

type SyncLoopContext = {
    accountId: number
    abortSignal: SyncLoop['abortSignal']
    queryClient: QueryClient
    syncHistory: ReturnType<typeof useSyncMailboxHistory>['mutateAsync']
    syncNewMessages: ReturnType<typeof useSyncMailbox>['mutateAsync']
}

const INVALIDATE_EVERY_BATCHES = 5
const UNKNOWN_TOTAL = 0
const IDLE_ACCOUNT_SYNC: AccountHistoricalSync = { state: 'idle', progress: { synced: 0, totalEstimate: 0 }, error: null }
const NO_RUNNING_ACCOUNT_IDS: number[] = []

const accountSyncs = new Map<number, AccountHistoricalSync>()
const resumeCursors = new Map<number, string>()
const runningLoops = new Map<number, SyncLoop>()
const { subscribe, notify } = createListeners()
let runningAccountIds = NO_RUNNING_ACCOUNT_IDS

const getAccountSync = (accountId: number | undefined) =>
    accountId === undefined ? IDLE_ACCOUNT_SYNC : (accountSyncs.get(accountId) ?? IDLE_ACCOUNT_SYNC)

const patchAccountSync = (accountId: number, patch: Partial<AccountHistoricalSync>) => {
    accountSyncs.set(accountId, { ...getAccountSync(accountId), ...patch })
    notify()
}

const registerLoop = (accountId: number, loop: SyncLoop) => {
    runningLoops.set(accountId, loop)
    runningAccountIds = [...runningLoops.keys()]
    notify()
}

const releaseLoop = (accountId: number, loop: SyncLoop) => {
    if (runningLoops.get(accountId) !== loop) return
    runningLoops.delete(accountId)
    runningAccountIds = [...runningLoops.keys()]
    notify()
}

const runLoop = async ({ accountId, abortSignal, queryClient, syncHistory, syncNewMessages }: SyncLoopContext) => {
    const invalidateLists = () => {
        queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.MESSAGES.ALL })
        queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.FOLDERS.ALL })
    }

    const fail = (error: HistoricalSyncError) => {
        patchAccountSync(accountId, { state: 'error', error })
        invalidateLists()
    }

    patchAccountSync(accountId, { state: 'syncing', error: null })

    const saveBatch = ({ cursor, hasMore, syncedSoFar, totalEstimate }: MailboxHistoryBatch, count: number) => {
        if (cursor === null || !hasMore) resumeCursors.delete(accountId)
        else resumeCursors.set(accountId, cursor)
        patchAccountSync(accountId, { progress: { synced: syncedSoFar, totalEstimate: totalEstimate ?? UNKNOWN_TOTAL } })
        if (count % INVALIDATE_EVERY_BATCHES === 0) invalidateLists()
    }

    try {
        const end = await fetchMailboxHistory({
            accountId,
            cursor: resumeCursors.get(accountId),
            fetchBatch: syncHistory,
            onBatch: saveBatch,
            shouldStop: () => abortSignal.isAborted,
        })
        if (end === 'stalled' || end === 'batch-limit') return fail({ code: end })

        patchAccountSync(accountId, { state: end === 'completed' ? 'completed' : 'idle' })
        invalidateLists()
        if (end === 'stopped') return

        await Promise.allSettled([syncNewMessages({ accountId })])
        queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.ACCOUNTS })
    } catch (error) {
        fail({ code: 'failed', reason: isApiError(error) ? error : null })
    }
}

/**
 * Fetches the older messages of an account batch by batch. An interrupted fetch goes on by itself when the hub reports one.
 * The progress of every account is kept outside the component, so it survives a change of account. Leaving the screen stops after the current batch.
 * @param accountId - the account whose `state`, `progress` and `error` are returned, and which `start` and `stop` act on
 */
export const useMailboxHistoricalSync = (accountId: number | undefined) => {
    const ownedLoopsRef = useRef(new Set<SyncLoop>())
    const didAutoResumeRef = useRef(false)

    const queryClient = useQueryClient()
    const { mutateAsync: syncHistory } = useSyncMailboxHistory()
    const { mutateAsync: syncNewMessages } = useSyncMailbox()
    const accountSync = useSyncExternalStore(
        subscribe,
        () => getAccountSync(accountId),
        () => IDLE_ACCOUNT_SYNC,
    )
    const currentRunningAccountIds = useSyncExternalStore(
        subscribe,
        () => runningAccountIds,
        () => NO_RUNNING_ACCOUNT_IDS,
    )
    const { data: syncStatus } = useQuery(mailboxSyncStatusQueryOptions(accountId))
    const serverSync = syncStatus?.historicalSync
    const isResumable = serverSync?.status === 'running' || serverSync?.status === 'paused'

    const startAccount = async (targetAccountId: number) => {
        const previousLoop = runningLoops.get(targetAccountId)
        if (previousLoop && !previousLoop.abortSignal.isAborted) return

        const abortSignal = { isAborted: false }
        const context = { accountId: targetAccountId, abortSignal, queryClient, syncHistory, syncNewMessages }
        const done = previousLoop ? previousLoop.done.then(() => runLoop(context)) : runLoop(context)
        const loop = { abortSignal, done }
        const ownedLoops = ownedLoopsRef.current
        registerLoop(targetAccountId, loop)
        ownedLoops.add(loop)

        await done
        ownedLoops.delete(loop)
        releaseLoop(targetAccountId, loop)
    }

    const start = async () => {
        if (accountId !== undefined) await startAccount(accountId)
    }

    const stop = () => {
        const loop = accountId === undefined ? undefined : runningLoops.get(accountId)
        if (loop) loop.abortSignal.isAborted = true
    }

    const resume = useEffectEvent(() => {
        void start()
    })

    useEffect(() => {
        const ownedLoops = ownedLoopsRef.current
        return () => {
            ownedLoops.forEach((loop) => {
                loop.abortSignal.isAborted = true
            })
        }
    }, [])

    useEffect(() => {
        didAutoResumeRef.current = false
    }, [accountId])

    useEffect(() => {
        if (!isResumable || didAutoResumeRef.current) return
        didAutoResumeRef.current = true
        resume()
    }, [isResumable, accountId])

    const shownSync: AccountHistoricalSync =
        accountSync.state === 'idle' && serverSync?.status === 'running'
            ? {
                  ...accountSync,
                  state: 'syncing',
                  progress: { synced: serverSync.syncedCount ?? 0, totalEstimate: serverSync.totalEstimate ?? UNKNOWN_TOTAL },
              }
            : accountSync

    return { ...shownSync, runningAccountIds: currentRunningAccountIds, start, startAccount, stop }
}
