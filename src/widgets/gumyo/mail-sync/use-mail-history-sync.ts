'use client'

import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useSyncMailHistory } from '@entities/gumyo/mail-sync/mail-sync.query'
import type { MailHistoryBatch } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

type Position = { cursor?: string; sessionId?: number; earlierCount: number; sessionCount: number; total: number | null }
type Positions = Readonly<Record<number, Position | undefined>>
type HistorySyncState = 'idle' | 'running' | 'stopping' | 'stopped' | 'failed'

type MailHistorySyncOptions = { accountId: number; onComplete: (folderId: number) => void; onFail: (error: unknown) => void }

const START: Position = { earlierCount: 0, sessionCount: 0, total: null }
const NO_POSITIONS: Positions = {}

/** The hub starts to count again after a failure, although it goes on from the same cursor. */
const moveOn = ({ sessionId, earlierCount, sessionCount }: Position, batch: MailHistoryBatch): Position => ({
    cursor: batch.cursor ?? undefined,
    sessionId: batch.sessionId,
    earlierCount: sessionId === undefined || sessionId === batch.sessionId ? earlierCount : earlierCount + sessionCount,
    sessionCount: batch.syncedSoFar,
    total: batch.totalEstimate,
})

/**
 * Fetches the older mail of one folder of an own account batch by batch until there is no more, `stop` is called, a batch fails or the screen is left.
 * It never starts again by itself, and the next `start` of the same folder goes on where it ended,
 * even after the screen was left and opened again. Without a folder the hub takes the inbox.
 */
export const useMailHistorySync = ({ accountId, onComplete, onFail }: MailHistorySyncOptions) => {
    const canContinueRef = useRef(false)

    const [state, setState] = useState<HistorySyncState>('idle')
    const [folderId, setFolderId] = useState<number>()

    const queryClient = useQueryClient()
    const positionsKey = CONSOLE_QUERY_KEY.MAIL_HISTORY_POSITIONS.DETAIL(accountId)
    const { data: positions = NO_POSITIONS } = useQuery<Positions>({
        queryKey: positionsKey,
        queryFn: skipToken,
        staleTime: Infinity,
        gcTime: Infinity,
    })
    const { mutateAsync: fetchBatch } = useSyncMailHistory()

    const isBusy = state === 'running' || state === 'stopping'
    const position = folderId === undefined ? undefined : positions[folderId]
    const progress = position ? { synced: position.earlierCount + position.sessionCount, total: position.total } : null

    const fetchRest = async (from: Position, requestedId?: number): Promise<void> => {
        const batch = await fetchBatch({ accountId, folderId: requestedId, cursor: from.cursor })
        const next = moveOn(from, batch)
        setFolderId(batch.hasMore ? batch.folderId : undefined)
        queryClient.setQueryData<Positions>(positionsKey, (current) => ({ ...current, [batch.folderId]: batch.hasMore ? next : undefined }))

        if (!batch.hasMore) {
            setState('idle')
            onComplete(batch.folderId)
            return
        }
        if (canContinueRef.current) return fetchRest(next, batch.folderId)
        setState('stopped')
    }

    const start = async (requestedId?: number) => {
        if (isBusy) return
        canContinueRef.current = true
        setState('running')
        setFolderId(requestedId)

        try {
            await fetchRest((requestedId === undefined ? undefined : positions[requestedId]) ?? START, requestedId)
        } catch (error) {
            setState('failed')
            onFail(error)
        }
    }

    const stop = () => {
        canContinueRef.current = false
        setState('stopping')
    }

    useEffect(
        () => () => {
            canContinueRef.current = false
        },
        [],
    )

    return { state, folderId, progress, isBusy, start, stop, hasPosition: (id: number) => positions[id] !== undefined }
}
