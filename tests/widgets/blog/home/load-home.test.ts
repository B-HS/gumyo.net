import { afterEach, expect, mock, test } from 'bun:test'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const { loadHome } = await import('@widgets/blog/home/load-home')

const PAGINATION = { page: 1, limit: 1, total: 0, totalPages: 0 }

const CATEGORIES = [
    { categoryId: 1, category: '일기', isHide: false, postCount: 2 },
    { categoryId: 2, category: '비어 있음', isHide: false, postCount: 0 },
    { categoryId: 4, category: '도구', isHide: false, postCount: 5 },
    { categoryId: 3, category: '개발', isHide: false, postCount: 5 },
]

const TAGS = Array.from({ length: 25 }, (_, index) => ({ tagId: index + 1, tag: `tag-${index + 1}`, postCount: index }))

const respond = (path: string) => {
    if (path.startsWith('/api/blog/categories')) return createDataResponse({ categories: CATEGORIES })
    if (path.startsWith('/api/blog/tags')) return createDataResponse({ tags: TAGS })
    if (path.startsWith('/api/blog/messages')) return createDataResponse({ content: [], nextCursor: null, totalElements: 11 })

    return Response.json({ success: true, data: [], pagination: PAGINATION })
}

afterEach(() => mock.restore())

test('글이 있는 주제와 태그만 글이 많은 순서로 고르고 로그는 새 목록에서 읽는다', async () => {
    const calls = stubHub(({ path }) => respond(path))

    const home = await loadHome()

    expect(home.topics.map(({ categoryId }) => categoryId)).toEqual([3, 4, 1])
    expect(home.tags.map(({ tagId }) => tagId)).toEqual(Array.from({ length: 20 }, (_, index) => 25 - index))
    expect(home.logTotal).toBe(11)
    expect(calls.map(({ path }) => path)).toContain('/api/blog/messages?limit=10')
})
