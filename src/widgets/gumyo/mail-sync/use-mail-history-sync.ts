'use client'

import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useSyncMailHistory } from '@entities/gumyo/mail-sync/mail-sync.query'
import { fetchMailboxHistory } from '@entities/mailbox/fetch-mailbox-history'
import type { MailboxHistoryBatch } from '@entities/mailbox/mailbox-sync.schema'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

type Position = { cursor?: string; sessionId?: number; earlierCount: number; sessionCount: number; total: number | null }
type Positions = Readonly<Record<number, Position | undefined>>
type HistorySyncState = 'idle' | 'running' | 'stopping' | 'stopped' | 'failed'

type MailHistorySyncOptions = {
    accountId: number
    /** Folder of a round that was interrupted and that nobody goes on with. The hook then does, once, unless this window has already fetched from it. */
    interruptedFolderId: number | undefined
    onComplete: (folderId: number) => void
    onFail: (error: unknown) => void
}

const START: Position = { earlierCount: 0, sessionCount: 0, total: null }
const NO_POSITIONS: Positions = {}

/** The hub starts to count again after a failure, although it goes on from the same cursor. */
const moveOn = ({ sessionId, earlierCount, sessionCount }: Position, batch: MailboxHistoryBatch): Position => ({
    cursor: batch.cursor ?? undefined,
    sessionId: batch.sessionId,
    earlierCount: sessionId === undefined || sessionId === batch.sessionId ? earlierCount : earlierCount + sessionCount,
    sessionCount: batch.syncedSoFar,
    total: batch.totalEstimate,
})

/**
 * Fetches the older mail of one folder of an own account batch by batch until there is no more, `stop` is called, a batch fails or the screen is left.
 * It does not start again by itself after that, and the next `start` of the same folder goes on where it ended,
 * even after the screen was left and opened again. Without a folder the hub takes the inbox.
 */
export const useMailHistorySync = ({ accountId, interruptedFolderId, onComplete, onFail }: MailHistorySyncOptions) => {
    const canContinueRef = useRef(false)
    const didResumeRef = useRef(false)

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

    const start = async (requestedId?: number) => {
        if (isBusy) return
        canContinueRef.current = true
        setState('running')
        setFolderId(requestedId)

        let current = (requestedId === undefined ? undefined : positions[requestedId]) ?? START
        let currentFolderId = requestedId

        const saveBatch = (batch: MailboxHistoryBatch) => {
            current = moveOn(current, batch)
            currentFolderId = batch.folderId
            const next = batch.hasMore ? current : undefined
            setFolderId(batch.hasMore ? batch.folderId : undefined)
            queryClient.setQueryData<Positions>(positionsKey, (saved) => ({ ...saved, [batch.folderId]: next }))
        }

        const fail = (error: unknown) => {
            setState('failed')
            onFail(error)
        }

        try {
            const end = await fetchMailboxHistory({
                accountId,
                folderId: requestedId,
                cursor: current.cursor,
                fetchBatch,
                onBatch: saveBatch,
                shouldStop: () => !canContinueRef.current,
            })
            if (end === 'stopped') return setState('stopped')
            if (end !== 'completed') return fail(end)
            setState('idle')
            if (currentFolderId !== undefined) onComplete(currentFolderId)
        } catch (error) {
            fail(error)
        }
    }

    const stop = () => {
        canContinueRef.current = false
        setState('stopping')
    }

    const resume = useEffectEvent((interruptedId: number) => {
        if (positions[interruptedId] === undefined) void start(interruptedId)
    })

    useEffect(() => {
        if (interruptedFolderId === undefined || didResumeRef.current) return
        didResumeRef.current = true
        resume(interruptedFolderId)
    }, [interruptedFolderId])

    useEffect(
        () => () => {
            canContinueRef.current = false
        },
        [],
    )

    return { state, folderId, progress, isBusy, start, stop, hasPosition: (id: number) => positions[id] !== undefined }
}
