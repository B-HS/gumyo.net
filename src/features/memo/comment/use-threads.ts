'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useEffect, useEffectEvent } from 'react'
import { threadQueryOptions, threadsQueryOptions } from '@entities/memo/comment/comment.query'
import type { MemoThread } from '@entities/memo/comment/comment.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useCommentCommands } from '@features/memo/comment/use-comment-commands'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

const NO_THREADS: readonly MemoThread[] = []

/** The hub keeps no word about a page that it cannot read, or that has no text. A page that it does not know yet has none either. */
export const hasComments = ({ kind, encryption, trashedAt, seq }: MemoPage) =>
    kind !== 'folder' && kind !== 'smart_folder' && kind !== 'database' && encryption === null && trashedAt === null && seq > 0

/** What people still talk about on a page. They are read once with the page, and the hub tells of each that changes. */
export const useOpenThreads = (page: MemoPage | undefined) => {
    const pageId = page?.id ?? ''
    const { listenThreads } = useMemoStore()
    const { readAgain } = useCommentCommands(pageId)
    const { data = NO_THREADS } = useInfiniteQuery({
        ...threadsQueryOptions(pageId, 'open'),
        enabled: page !== undefined && hasComments(page),
        select: ({ pages }) => pages.flatMap(({ items }) => items),
    })

    const hear = useEffectEvent((event: { pageId: string; threadId: string }) => {
        if (event.pageId === pageId) void readAgain(event.threadId)
    })

    useEffect(() => listenThreads((event) => hear(event)), [listenThreads])

    return data
}

/** One conversation by its id, for a link to it. */
export const useLinkedThread = (threadId: string | null) =>
    useQuery({ ...threadQueryOptions(threadId ?? ''), enabled: threadId !== null, staleTime: Infinity }).data ?? null
