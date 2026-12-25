import { afterEach, expect, mock, test } from 'bun:test'
import { POST_FACETS } from '@tests/support/post-fixture'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const { getHomeStats } = await import('@entities/blog/home-stats')

afterEach(() => mock.restore())

test('글 수는 조건 없는 전체, 로그 수는 새 목록의 전체, 주제 수는 글이 있는 카테고리만 센다', async () => {
    const calls = stubHub(({ path }) =>
        createDataResponse(path.startsWith('/api/blog/messages') ? { content: [], nextCursor: null, totalElements: 11 } : POST_FACETS),
    )

    expect(await getHomeStats()).toEqual({ postCount: 3, logCount: 11, topicCount: 1 })
    expect(calls.map(({ path }) => path).toSorted()).toEqual(['/api/blog/messages?limit=1', '/api/blog/posts/facets'])
})
