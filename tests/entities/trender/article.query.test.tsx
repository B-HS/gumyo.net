import { afterEach, describe, expect, mock, test } from 'bun:test'
import { useInfiniteQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { articleListQueryOptions } from '@entities/trender/article/article.query'
import { getQueryClient } from '@shared/query/query-client'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const ARTICLE = { id: 1, title: '첫 기사', sourceValue: 'qiita:tag:ai', vendor: null, publishedAt: null }

const renderList = () => {
    const queryClient = getQueryClient()
    return renderHook(() => useInfiniteQuery(articleListQueryOptions({ lang: 'ko', q: 'bun' })), { wrapper: createQueryWrapper(queryClient) })
}

afterEach(() => {
    getQueryClient().clear()
    mock.restore()
})

describe('기사 목록의 다음 쪽', () => {
    test('받은 커서로 같은 조건의 다음 쪽을 받고 커서가 없으면 끝난다', async () => {
        const calls = stubHub(({ path }) =>
            createDataResponse(
                path.includes('cursor')
                    ? { articles: [{ ...ARTICLE, id: 2 }], nextCursor: null }
                    : { articles: [ARTICLE], nextCursor: '1798120800000_1' },
            ),
        )
        const { result } = renderList()
        await waitFor(() => expect(result.current.hasNextPage).toBe(true))

        await act(async () => void (await result.current.fetchNextPage()))
        await waitFor(() => expect(result.current.hasNextPage).toBe(false))
        expect(result.current.data?.pages.flatMap(({ articles }) => articles.map(({ id }) => id))).toEqual([1, 2])
        expect(calls.map(({ path }) => path)).toEqual([
            '/api/trender/articles?lang=ko&q=bun',
            '/api/trender/articles?lang=ko&q=bun&cursor=1798120800000_1',
        ])
    })

    test.each([429, 500])('%p 이면 저절로 다시 부르지 않는다', async (status) => {
        const calls = stubHub(() => createErrorResponse(status, 'FAILED', '거절'))
        const { result } = renderList()

        await waitFor(() => expect(result.current.error).toMatchObject({ status }))
        expect(result.current.failureCount).toBe(1)
        expect(calls).toHaveLength(1)
    })
})
