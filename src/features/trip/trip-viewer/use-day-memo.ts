'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'

export type DayMemoStatus = 'idle' | 'saving' | 'saved' | 'failed'

export type DayMemo = { content: string; status: DayMemoStatus; isReady: boolean }

type DayMemoDraft = Pick<DayMemo, 'content' | 'status'>

type DayMemoEntry = {
    content: string
    savedContent?: string
    timer?: ReturnType<typeof setTimeout>
    isSending: boolean
    isQueued: boolean
}

type DayMemoOptions = {
    activeDayId: string | null
    memos: Record<string, string> | undefined
    onSave: (input: { dayId: string; content: string }) => Promise<unknown>
}

const MEMO_DEBOUNCE_MS = 500

/**
 * Keeps the memo drafts of every day and saves them half a second after the last key, one request at a time for each day.
 * Changing `activeDayId`, hiding the page and unmounting save at once. A failed draft stays and is sent again then.
 * Until `memos` arrives the memo is not ready, so an empty field cannot replace the stored text.
 */
export const useDayMemo = ({ activeDayId, memos, onSave }: DayMemoOptions) => {
    const entriesRef = useRef(new Map<string, DayMemoEntry>())
    const [drafts, setDrafts] = useState<Record<string, DayMemoDraft>>({})

    const setDraft = (dayId: string, draft: DayMemoDraft) => setDrafts((previous) => ({ ...previous, [dayId]: draft }))

    const sendMemo = async (dayId: string): Promise<void> => {
        const entry = entriesRef.current.get(dayId)
        if (!entry) return

        clearTimeout(entry.timer)
        entry.timer = undefined
        if (entry.isSending) {
            entry.isQueued = true
            return
        }

        const { content } = entry
        if (content === entry.savedContent) {
            setDraft(dayId, { content, status: 'saved' })
            return
        }

        entry.isSending = true
        setDraft(dayId, { content, status: 'saving' })
        const isSaved = await onSave({ dayId, content }).then(
            () => true,
            () => false,
        )
        entry.isSending = false
        if (isSaved) entry.savedContent = content

        if (entry.isQueued) {
            entry.isQueued = false
            await sendMemo(dayId)
            return
        }
        if (entry.timer === undefined) setDraft(dayId, { content: entry.content, status: isSaved ? 'saved' : 'failed' })
    }

    const flushMemos = useEffectEvent(() => {
        entriesRef.current.forEach((entry, dayId) => {
            if (entry.content !== entry.savedContent) void sendMemo(dayId)
        })
    })

    const handleMemoChange = (dayId: string, content: string) => {
        if (!memos) return

        const entry = entriesRef.current.get(dayId) ?? { content, isSending: false, isQueued: false }
        clearTimeout(entry.timer)
        entry.content = content
        entry.timer = setTimeout(() => void sendMemo(dayId), MEMO_DEBOUNCE_MS)
        entriesRef.current.set(dayId, entry)
        setDraft(dayId, { content, status: 'saving' })
    }

    const getMemo = (dayId: string): DayMemo => ({
        content: drafts[dayId]?.content ?? memos?.[dayId] ?? '',
        status: drafts[dayId]?.status ?? 'idle',
        isReady: memos !== undefined,
    })

    useEffect(() => () => flushMemos(), [activeDayId])

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') flushMemos()
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
    }, [])

    return { getMemo, handleMemoChange }
}
