import { afterEach, describe, expect, mock, test } from 'bun:test'
import { PAGINATION } from '@tests/support/fake-hub'
import { POST } from '@tests/support/post-fixture'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { loadArticleList } = await import('@widgets/blog/article-list/load-article-list')

const TAG = { PUBLIC: 1, DRAFT_ONLY: 9, UNUSED: 5 } as const
const LIST_PATH = '/api/blog/posts'
const FACETS_PATH = '/api/blog/posts/facets'

const PUBLIC_CATEGORIES = [
    { categoryId: 1, category: '개발', isHide: false, postCount: 2 },
    { categoryId: 2, category: '일상', isHide: false, postCount: 5 },
    { categoryId: 3, category: '빈 주제', isHide: false, postCount: 0 },
]
const PUBLIC_TAGS = [
    { tagId: TAG.PUBLIC, tag: 'rust', postCount: 2 },
    { tagId: TAG.UNUSED, tag: 'unused', postCount: 0 },
]
const CONDITION_FACETS = {
    scopeTotal: 7,
    categories: [{ categoryId: 1, category: '개발', isHide: false, count: 1 }],
    tags: [],
}
const DRAFT_FACETS = {
    scopeTotal: 4,
    categories: [
        { categoryId: 1, category: '개발', isHide: false, count: 3 },
        { categoryId: 2, category: '일상', isHide: false, count: 0 },
    ],
    tags: [{ tagId: TAG.DRAFT_ONLY, tag: '초안 전용', count: 1 }],
}
const COUNTS = { published: 7, scheduled: 0, draft: 4, hidden: 0, revising: 0 }

type HubOptions = { role?: string; total?: number; totalPages?: number; failures?: Record<string, number> }

const startHub = ({ role, total = 7, totalPages = 1, failures = {} }: HubOptions = {}) => {
    const respond = ({ path }: HubCall) => {
        const { pathname, searchParams } = new URL(path, 'http://hub.test')
        const failure = failures[pathname]
        if (failure && searchParams.get('limit') !== '1') return createErrorResponse(failure, 'FAILED', '거절')
        if (pathname === LIST_PATH) {
            const page = Number(searchParams.get('page') ?? 1)
            return Response.json({ success: true, data: [POST], pagination: { ...PAGINATION, page, total, totalPages } })
        }
        if (pathname === FACETS_PATH)
            return createDataResponse(searchParams.size === 1 && searchParams.has('status') ? DRAFT_FACETS : CONDITION_FACETS)
        if (pathname === '/api/blog/categories') return createDataResponse({ categories: PUBLIC_CATEGORIES })
        if (pathname === '/api/blog/tags') return createDataResponse({ tags: PUBLIC_TAGS })
        if (pathname === '/api/blog/admin/posts/counts') return createDataResponse(COUNTS)

        return Response.json(role ? { user: { id: 'user-1', name: '김하늘', email: 'haneul@example.com', image: null, role } } : null)
    }

    return stubHub(respond)
}

const listPaths = (calls: readonly HubCall[], pathname: string) =>
    calls.map(({ path }) => path).filter((path) => path === pathname || path.startsWith(`${pathname}?`))

afterEach(() => mock.restore())

describe('공개 목록', () => {
    test('조건이 없으면 글이 있는 항목을 많은 순으로 두고 세션과 facets 를 부르지 않는다', async () => {
        const calls = startHub()
        const list = await loadArticleList({})

        expect(list.categories.map(({ label, count }) => [label, count])).toEqual([
            ['일상', 5],
            ['개발', 2],
        ])
        expect(list.tags.map(({ label }) => label)).toEqual(['rust'])
        expect([list.scopeTotal, list.hasConditions, list.isSearchLimited]).toEqual([7, false, false])
        expect(calls).toHaveLength(3)
    })

    test('조건을 걸면 자리는 그대로 두고 수만 바꾸며 0이 된 항목도 남긴다', async () => {
        const calls = startHub({ total: 1 })
        const list = await loadArticleList({ keyword: 'bun', categoryId: '1', tagIds: '1' })

        expect(list.categories.map(({ label, count }) => [label, count])).toEqual([
            ['일상', 0],
            ['개발', 1],
        ])
        expect(list.tags).toEqual([{ id: TAG.PUBLIC, label: 'rust', count: 0 }])
        expect(list.scopeTotal).toBe(7)
        expect(listPaths(calls, LIST_PATH)).toHaveLength(1)
        expect(listPaths(calls, FACETS_PATH)).toEqual([`${FACETS_PATH}?keyword=bun&categoryId=1&tagIds=1&tagMatch=all`])
    })

    test('옛 tagId 를 읽고, 범위를 넘은 쪽은 마지막 쪽을 다시 부른다', async () => {
        startHub({ totalPages: 2 })

        expect((await loadArticleList({ tagId: '1', page: '99' })).query).toMatchObject({ tagIds: [TAG.PUBLIC], page: 2 })
    })
})

describe('검색 한도', () => {
    test('목록이 429 면 결과 없이 거르기와 검색어를 남긴다', async () => {
        startHub({ failures: { [LIST_PATH]: 429 } })
        const list = await loadArticleList({ keyword: 'bun' })

        expect(list).toMatchObject({ isSearchLimited: true, result: undefined, scopeTotal: 7, query: { keyword: 'bun' } })
        expect(list.categories).toHaveLength(2)
    })

    test('facets 만 429 면 목록은 나오고 수는 조건이 없을 때의 값이다', async () => {
        const calls = startHub({ total: 3, failures: { [FACETS_PATH]: 429 } })
        const list = await loadArticleList({ keyword: 'bun' })

        expect(list.isSearchLimited).toBe(false)
        expect(list.result?.data).toHaveLength(1)
        expect(list.categories.map(({ count }) => count)).toEqual([5, 2])
        expect(listPaths(calls, LIST_PATH)).toContain(`${LIST_PATH}?limit=1&view=summary`)
    })

    test.each([LIST_PATH, FACETS_PATH])('%s 의 다른 오류는 던진다', async (path) => {
        startHub({ failures: { [path]: 500 } })

        await expect(loadArticleList({ keyword: 'bun' })).rejects.toMatchObject({ status: 500 })
    })
})

describe('상태', () => {
    const DRAFT_SEARCH = { status: 'draft', tagIds: String(TAG.DRAFT_ONLY) }

    test('관리자는 초안에만 있는 태그로 거르고 그 상태의 항목과 수를 본다', async () => {
        const calls = startHub({ role: 'admin' })
        const list = await loadArticleList(DRAFT_SEARCH)

        expect(list.query).toMatchObject({ status: 'draft', tagIds: [TAG.DRAFT_ONLY] })
        expect(list.categories).toEqual([{ id: 1, label: '개발', count: 1 }])
        expect(list.tags).toEqual([{ id: TAG.DRAFT_ONLY, label: '초안 전용', count: 0 }])
        expect(list.scopeTotal).toBe(4)
        expect(list.adminCounts).toEqual(COUNTS)
        expect(listPaths(calls, LIST_PATH)).toEqual([expect.stringContaining('status=draft')])
    })

    test.each([undefined, 'user', 'editor'])('%s 는 공개 목록을 보고 관리용 조회를 부르지 않는다', async (role) => {
        const calls = startHub({ role })
        const list = await loadArticleList(DRAFT_SEARCH)

        expect(list.query).toMatchObject({ status: undefined, tagIds: [] })
        expect(list.adminCounts).toBeUndefined()
        expect(calls.filter(({ path }) => path.includes('status=') || path.includes('/admin/'))).toEqual([])
    })
})
