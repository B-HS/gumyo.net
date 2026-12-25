import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { POST } from '@tests/support/post-fixture'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const connection = mock(async () => undefined)
mock.module('next/server', () => ({ connection }))

const { default: sitemap } = await import('@app/sites/blog/sitemap')

const ORIGIN = 'https://blog.gumyo.net'
const OLD = '2026-12-01T00:00:00.000Z'
const LATE = '2026-12-20T00:00:00.000Z'

beforeEach(() => {
    process.env.HUB_API_URL = 'https://hub.test'
    connection.mockClear()
})

afterEach(() => {
    delete process.env.HUB_API_URL
    mock.restore()
})

const answerHub = ({ posts, totalPages }: { posts: readonly unknown[]; totalPages: number }) =>
    stubHub(({ path }) => {
        if (path.startsWith('/api/blog/posts/feed')) return createDataResponse({ posts })
        if (path.startsWith('/api/blog/categories'))
            return createDataResponse({
                categories: [
                    { categoryId: 1, category: '개발', isHide: false, postCount: 2 },
                    { categoryId: 2, category: '빈 분류', isHide: false, postCount: 0 },
                ],
            })
        return createDataResponse({ content: [], totalElements: 0, totalPages, prev: null, next: null })
    })

test('루트, 목록, 로그의 쪽, 글이 있는 분류, 글을 요청마다 읽어 적는다', async () => {
    const calls = answerHub({ posts: [{ ...POST, publishedAt: OLD, updatedAt: LATE }], totalPages: 3 })

    expect(await sitemap()).toEqual([
        { url: ORIGIN, lastModified: LATE },
        { url: `${ORIGIN}/article`, lastModified: LATE },
        { url: `${ORIGIN}/log`, lastModified: undefined },
        { url: `${ORIGIN}/log/page/2` },
        { url: `${ORIGIN}/log/page/3` },
        { url: `${ORIGIN}/article?categoryId=1` },
        { url: `${ORIGIN}/article/7`, lastModified: LATE },
    ])
    expect(connection).toHaveBeenCalledTimes(1)
    expect(calls.map(({ path }) => path)).toContain('/api/blog/posts/feed?limit=5000')
})

test('글과 로그가 없으면 기본 주소와 분류만 있다', async () => {
    answerHub({ posts: [], totalPages: 0 })

    expect((await sitemap()).map(({ url }) => url)).toEqual([ORIGIN, `${ORIGIN}/article`, `${ORIGIN}/log`, `${ORIGIN}/article?categoryId=1`])
})
