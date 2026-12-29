import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import type { MemoThread, MemoThreadList, ThreadState } from '@entities/memo/comment/comment.schema'
import { threadsQueryOptions } from '@entities/memo/comment/comment.query'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

type ThreadPages = InfiniteData<MemoThreadList, string>

const STATES: readonly ThreadState[] = ['open', 'resolved']

const hasThread = ({ pages }: ThreadPages, id: string) => pages.some(({ items }) => items.some((item) => item.id === id))

/** Puts a conversation where the old one was, or at the end of the list, as the hub sorts them. */
const withThread = (data: ThreadPages, thread: MemoThread): ThreadPages => {
    if (hasThread(data, thread.id))
        return { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.map((item) => (item.id === thread.id ? thread : item)) })) }
    if (data.pages.at(-1)?.nextCursor !== null) return data
    return { ...data, pages: data.pages.map((page, index) => (index === data.pages.length - 1 ? { ...page, items: [...page.items, thread] } : page)) }
}

const withoutThread = (data: ThreadPages, id: string): ThreadPages => ({
    ...data,
    pages: data.pages.map((page) => ({ ...page, items: page.items.filter((item) => item.id !== id) })),
})

/** Shows a conversation in the list that it belongs to now. `null` takes it out of both. */
export const keepThread = (queryClient: QueryClient, pageId: string, id: string, thread: MemoThread | null) => {
    const state = thread?.resolvedAt == null ? 'open' : 'resolved'
    STATES.forEach((other) =>
        queryClient.setQueryData(threadsQueryOptions(pageId, other).queryKey, (data) => {
            if (data === undefined) return undefined
            return thread !== null && other === state ? withThread(data, thread) : withoutThread(data, id)
        }),
    )
    if (thread !== null && queryClient.getQueryData(MEMO_QUERY_KEY.THREAD(id)) !== undefined)
        queryClient.setQueryData(MEMO_QUERY_KEY.THREAD(id), thread)
}
