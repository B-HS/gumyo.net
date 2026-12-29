'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { findVersionBefore } from '@entities/memo/history/history-list'
import { memoHistoryQueryOptions } from '@entities/memo/history/history.query'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** What was done with a memo. It reads on until `versionId` and the version before it are there, so that the two can be compared. */
export const useMemoHistory = (pageId: string, versionId: string | null) => {
    const { bodies } = useMemoStore()
    const history = useInfiniteQuery(memoHistoryQueryOptions(pageId, bodies.leaveVersions))
    const { data, hasNextPage, isFetching, isError, fetchNextPage } = history

    const entries = data?.pages.flatMap(({ items }) => items) ?? []
    const version = entries.find((entry) => entry.type === 'version' && entry.id === versionId)
    const earlier = versionId === null || version === undefined ? undefined : findVersionBefore(entries, versionId)
    const isIncomplete = versionId !== null && earlier === undefined && hasNextPage

    useEffect(() => {
        if (isIncomplete && !isFetching && !isError) void fetchNextPage()
    }, [isIncomplete, isFetching, isError, fetchNextPage])

    return { ...history, entries, version: version?.type === 'version' ? version : undefined, earlier, isIncomplete }
}
