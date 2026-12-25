import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { type InfiniteData, notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ArticlePage } from '@entities/trender/article/article.schema'
import type { Marks } from '@entities/trender/mark/mark.schema'
import { TRENDER_QUERY_KEY } from '@shared/trender/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const { useBookmarkedArticles, useMarkArticleViewed, useMarks, useSetBookmark } = await import('@entities/trender/mark/mark.query')

notifyManager.setScheduler(queueMicrotask)

const { showError } = setUpFakeToast()

const USER_ID = 'user-1'
const LIST_KEY = TRENDER_QUERY_KEY.MARKS.LIST(USER_ID, { articleIds: [1, 2] })
const DETAIL_KEY = TRENDER_QUERY_KEY.MARKS.LIST(USER_ID, { articleIds: [1] })
const OTHER_USER_KEY = TRENDER_QUERY_KEY.MARKS.LIST('user-2', { articleIds: [1] })
const BOOKMARKS_KEY = TRENDER_QUERY_KEY.BOOKMARKS(USER_ID)
const NO_MARKS: Marks = { viewedArticleIds: [], bookmarkedArticleIds: [], bookmarkedReportIds: [] }
const BOOKMARKED: Marks = { ...NO_MARKS, bookmarkedArticleIds: [1], bookmarkedReportIds: [1] }

const createPage = (ids: number[], nextCursor: string | null = null): ArticlePage => ({
    articles: ids.map((id) => ({ id, title: `기사 ${id}`, sourceValue: 'qiita:tag:ai', vendor: null, publishedAt: null })),
    nextCursor,
})

let queryClient: QueryClient

const render = <Result,>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(queryClient) }).result

const readMarks = (queryKey: readonly unknown[]) => queryClient.getQueryData<Marks>(queryKey)

const readBookmarkPages = () =>
    queryClient.getQueryData<InfiniteData<ArticlePage>>(BOOKMARKS_KEY)?.pages.map(({ articles }) => articles.map(({ id }) => id))

const isInvalidated = (queryKey: readonly unknown[]) => queryClient.getQueryState(queryKey)?.isInvalidated

const fillCache = (marks: Marks) => {
    ;[LIST_KEY, DETAIL_KEY, OTHER_USER_KEY].forEach((queryKey) => queryClient.setQueryData(queryKey, marks))
    queryClient.setQueryData(BOOKMARKS_KEY, { pages: [createPage([3, 1], 'next'), createPage([2, 1])], pageParams: ['', 'next'] })
}

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
    mock.restore()
})

describe('표시 조회', () => {
    test('비로그인이거나 물어볼 것이 없으면 hub 를 부르지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(NO_MARKS))
        render(() => [useMarks(null, { articleIds: [1] }), useMarks(USER_ID, { articleIds: [] }), useBookmarkedArticles(null)])
        await act(async () => undefined)

        expect(calls).toEqual([])
    })

    test('같은 묶음의 행은 요청 하나를 나눠 쓴다', async () => {
        const calls = stubHub(() => createDataResponse(BOOKMARKED))
        const result = render(() => [useMarks(USER_ID, { articleIds: [1, 2] }), useMarks(USER_ID, { articleIds: [2, 1] })])

        await waitFor(() => expect(result.current.map(({ data }) => data)).toEqual([BOOKMARKED, BOOKMARKED]))
        expect(calls).toHaveLength(1)
    })
})

describe('묶음이 바뀔 때의 표시', () => {
    const renderNext = async (userId: string, articleIds: number[]) => {
        const next = Promise.withResolvers<Response>()
        stubHub(() => next.promise)
        queryClient.setQueryData(LIST_KEY, BOOKMARKED)
        const { result, rerender } = renderHook(
            (props: { userId: string; articleIds: number[] }) => useMarks(props.userId, { articleIds: props.articleIds }),
            {
                wrapper: createQueryWrapper(queryClient),
                initialProps: { userId: USER_ID, articleIds: [1, 2] },
            },
        )
        rerender({ userId, articleIds })
        const shown = result.current.data
        await act(async () => next.resolve(createDataResponse(NO_MARKS)))
        return shown
    }

    test('행이 빠지기만 하면 새 표시를 받을 때까지 이전 표시를 보인다', async () => {
        expect(await renderNext(USER_ID, [1])).toEqual(BOOKMARKED)
    })

    test('모르는 행이 섞이거나 사용자가 바뀌면 이전 표시를 쓰지 않는다', async () => {
        expect(await renderNext(USER_ID, [1, 3])).toBeUndefined()
        expect(await renderNext('user-2', [1])).toBeUndefined()
    })
})

test('북마크 목록은 커서로 다음 쪽을 이어 받는다', async () => {
    stubHub(({ path }) => createDataResponse(path.includes('cursor=next') ? createPage([1]) : createPage([2], 'next')))
    const result = render(() => useBookmarkedArticles(USER_ID))
    await waitFor(() => expect(result.current.hasNextPage).toBe(true))
    await act(async () => result.current.fetchNextPage())

    await waitFor(() => expect(readBookmarkPages()).toEqual([[2], [1]]))
    expect(result.current.hasNextPage).toBe(false)
})

describe('북마크', () => {
    const startChange = async (type: 'article' | 'report', isBookmarked: boolean) => {
        const response = Promise.withResolvers<Response>()
        stubHub(() => response.promise)
        const result = render(() => useSetBookmark({ type, id: 1 }))
        await act(async () => result.current.mutate({ userId: USER_ID, isBookmarked }))
        return { response, result }
    }

    test('끄면 응답 전에 모든 표시와 북마크 목록의 모든 쪽에서 빠지고, 끝나면 다시 받게 한다', async () => {
        fillCache(BOOKMARKED)
        const { response, result } = await startChange('article', false)

        const expected = { ...BOOKMARKED, bookmarkedArticleIds: [] }
        expect([readMarks(LIST_KEY), readMarks(DETAIL_KEY), readMarks(OTHER_USER_KEY)]).toEqual([expected, expected, BOOKMARKED])
        expect(readBookmarkPages()).toEqual([[3], [2]])
        expect(isInvalidated(LIST_KEY)).toBe(false)

        await act(async () => response.resolve(createDataResponse({ bookmarked: false })))
        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect([LIST_KEY, DETAIL_KEY, BOOKMARKS_KEY, OTHER_USER_KEY].map(isInvalidated)).toEqual([true, true, true, false])
    })

    test('실패하면 표시와 목록을 되돌리고 알린다', async () => {
        fillCache(BOOKMARKED)
        const { response, result } = await startChange('article', false)
        await act(async () => response.resolve(createErrorResponse(500, 'INTERNAL_ERROR', '오류')))

        await waitFor(() => expect(result.current.isError).toBe(true))
        expect([readMarks(LIST_KEY), readMarks(DETAIL_KEY)]).toEqual([BOOKMARKED, BOOKMARKED])
        expect(readBookmarkPages()).toEqual([
            [3, 1],
            [2, 1],
        ])
        expect(isInvalidated(LIST_KEY)).toBe(true)
        expect(showError.mock.calls).toEqual([['북마크 처리에 실패했습니다']])
    })

    test('켜면 표시만 바로 바꾸고 북마크 목록은 다시 받게만 한다', async () => {
        fillCache(NO_MARKS)
        const { response } = await startChange('article', true)

        expect(readMarks(LIST_KEY)?.bookmarkedArticleIds).toEqual([1])
        expect(readBookmarkPages()).toEqual([
            [3, 1],
            [2, 1],
        ])
        await act(async () => response.resolve(createDataResponse({ bookmarked: true })))
        await waitFor(() => expect(isInvalidated(BOOKMARKS_KEY)).toBe(true))
    })

    test('리포트를 꺼도 번호가 같은 기사는 그대로다', async () => {
        fillCache(BOOKMARKED)
        const { response } = await startChange('report', false)

        expect(readMarks(LIST_KEY)).toEqual({ ...BOOKMARKED, bookmarkedReportIds: [] })
        expect(readBookmarkPages()).toEqual([
            [3, 1],
            [2, 1],
        ])
        await act(async () => response.resolve(createDataResponse({ bookmarked: false })))
    })

    test('진행 중이던 조회의 옛 값이 누른 값을 덮지 않는다', async () => {
        const oldMarks = Promise.withResolvers<Response>()
        const saved = Promise.withResolvers<Response>()
        stubHub(({ method }) => (method === 'GET' ? oldMarks.promise : saved.promise))
        queryClient.setQueryData(LIST_KEY, NO_MARKS, { updatedAt: 0 })
        const result = render(() => ({ marks: useMarks(USER_ID, { articleIds: [1, 2] }), change: useSetBookmark({ type: 'article', id: 1 }) }))
        await waitFor(() => expect(result.current.marks.isFetching).toBe(true))
        await act(async () => result.current.change.mutate({ userId: USER_ID, isBookmarked: true }))
        await act(async () => oldMarks.resolve(createDataResponse(NO_MARKS)))

        expect(result.current.marks.data?.bookmarkedArticleIds).toEqual([1])
        await act(async () => saved.resolve(createDataResponse({ bookmarked: true })))
    })

    test('표시를 받기 전에 누르면 목록을 새로 만들지 않는다', async () => {
        const { response } = await startChange('article', true)

        expect(queryClient.getQueryCache().getAll()).toEqual([])
        await act(async () => response.resolve(createDataResponse({ bookmarked: true })))
    })

    test('이어서 누르면 앞 요청이 끝난 뒤에 차례로 보낸다', async () => {
        fillCache(NO_MARKS)
        const first = Promise.withResolvers<Response>()
        const calls = stubHub(({ method }) => (method === 'PUT' ? first.promise : createDataResponse({ bookmarked: false })))
        const result = render(() => useSetBookmark({ type: 'article', id: 1 }))
        await act(async () => result.current.mutate({ userId: USER_ID, isBookmarked: true }))
        await act(async () => result.current.mutate({ userId: USER_ID, isBookmarked: false }))

        expect(readMarks(LIST_KEY)?.bookmarkedArticleIds).toEqual([])
        expect(calls.map(({ method }) => method)).toEqual(['PUT'])
        await act(async () => first.resolve(createDataResponse({ bookmarked: true })))
        await waitFor(() => expect(calls.map(({ method }) => method)).toEqual(['PUT', 'DELETE']))
    })
})

describe('읽음', () => {
    const startView = async (respond: () => Response) => {
        fillCache(NO_MARKS)
        stubHub(respond)
        const result = render(() => useMarkArticleViewed())
        await act(async () => result.current.mutate({ userId: USER_ID, articleId: 1 }))
        return result
    }

    test('모든 표시를 읽음으로 바꾸고 표시만 다시 받게 한다', async () => {
        const result = await startView(() => createDataResponse({ viewed: true }))

        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect([LIST_KEY, DETAIL_KEY].map((key) => readMarks(key)?.viewedArticleIds)).toEqual([[1], [1]])
        expect([LIST_KEY, DETAIL_KEY, BOOKMARKS_KEY].map(isInvalidated)).toEqual([true, true, false])
    })

    test('실패하면 알리지 않고 되돌린다', async () => {
        const result = await startView(() => createErrorResponse(500, 'INTERNAL_ERROR', '오류'))

        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(readMarks(LIST_KEY)).toEqual(NO_MARKS)
        expect(isInvalidated(LIST_KEY)).toBe(true)
        expect(showError).not.toHaveBeenCalled()
    })
})
