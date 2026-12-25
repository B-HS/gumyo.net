'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, type PropsWithChildren, useState } from 'react'
import { messageTimelineQueryOptions } from '@entities/blog-message/blog-message.client'
import { MESSAGE_PAGE_SIZE } from '@entities/blog-message/blog-message.constant'
import type { LogEntry } from '@features/blog/log/log-entry.type'
import { LogFeedContext, type LogFeedStatus } from '@features/blog/log/log-feed-context.client'
import { toLogEntry } from '@features/blog/log/to-log-entry'
import { createLogPagePath } from '@shared/blog/constants/log-path'

export type LogFeedProviderProps = PropsWithChildren<{
    serverEntryIds: readonly string[]
    serverOldestCreatedAt: string | null
    serverNextCursor: string | null
    total: number
}>

type Continuation = { afterId: string | undefined; entries: LogEntry[]; nextCursor: string | null }

const FRESH_STALE_TIME_MS = 0

const followsServerEntries = ({ afterId, entries }: Continuation, serverEntryIds: readonly string[]) =>
    serverEntryIds.some((id) => id === afterId) || entries.some(({ id }) => id === serverEntryIds.at(-1))

/**
 * Loads the logs after the ones drawn on the server. When the server draws newer logs and the loaded ones no longer follow them,
 * the loaded ones are dropped and read again from the new cursor, so no log between them is skipped.
 */
export const LogFeedProvider: FC<LogFeedProviderProps> = ({ serverEntryIds, serverOldestCreatedAt, serverNextCursor, total, children }) => {
    const [loaded, setLoaded] = useState<Continuation | null>(null)
    const [status, setStatus] = useState<LogFeedStatus>('idle')

    const queryClient = useQueryClient()
    const current = loaded && followsServerEntries(loaded, serverEntryIds) ? loaded : null
    const appendedEntries = (current?.entries ?? []).filter(({ id }) => !serverEntryIds.includes(id))
    const loadedCount = serverEntryIds.length + appendedEntries.length
    const nextCursor = current ? current.nextCursor : serverNextCursor

    const loadMore = async () => {
        if (status === 'loading' || nextCursor === null) return

        setStatus('loading')
        try {
            const { content, nextCursor: followingCursor } = await queryClient.fetchQuery({
                ...messageTimelineQueryOptions({ cursor: nextCursor }),
                staleTime: FRESH_STALE_TIME_MS,
                networkMode: 'always',
            })
            const newEntries = content.map(toLogEntry)
            setLoaded((latest) => {
                if (current === null) return { afterId: serverEntryIds.at(-1), entries: newEntries, nextCursor: followingCursor }
                if (latest?.nextCursor !== nextCursor) return latest

                const knownIds = new Set(latest.entries.map(({ id }) => id))
                return { ...latest, entries: [...latest.entries, ...newEntries.filter(({ id }) => !knownIds.has(id))], nextCursor: followingCursor }
            })
            setStatus('idle')
        } catch {
            setStatus('error')
        }
    }

    const removeEntry = (entryId: string) =>
        setLoaded((latest) => latest && { ...latest, entries: latest.entries.filter(({ id }) => id !== entryId) })

    const resetAppended = () => {
        setLoaded(null)
        setStatus('idle')
    }

    return (
        <LogFeedContext
            value={{
                appendedEntries,
                status,
                hasMore: nextCursor !== null,
                loadedCount,
                total,
                nextPageHref: createLogPagePath(Math.floor(loadedCount / MESSAGE_PAGE_SIZE) + 1),
                oldestCreatedAt: appendedEntries.at(-1)?.createdAt ?? serverOldestCreatedAt,
                loadMore,
                removeEntry,
                resetAppended,
            }}>
            {children}
        </LogFeedContext>
    )
}
