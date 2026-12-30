import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { PAGINATION } from '@tests/support/fake-hub'
import { POST } from '@tests/support/post-fixture'
import type { ArticleList } from '@widgets/blog/article-list/load-article-list'

const [push, refresh] = [mock(), mock()]
const useRouter = () => ({ push, refresh, prefetch: mock() })

mock.module('next/navigation', () => ({ useRouter, usePathname: () => '/article' }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession: async () => ({ data: null, error: null }) } }))

const { ArticleListView } = await import('@widgets/blog/article-list/article-list-view')

const LIST: ArticleList = {
    query: { tagIds: [], isNoticeOnly: false, page: 1 },
    categories: [{ id: 1, label: '개발', count: 2 }],
    tags: [{ id: 3, label: 'bun', count: 1 }],
    result: { data: [POST], pagination: PAGINATION },
    isSearchLimited: false,
    scopeTotal: 3,
    adminCounts: undefined,
    hasConditions: false,
}
const SEARCH_LIST: ArticleList = {
    ...LIST,
    query: { categoryId: 1, tagIds: [3], keyword: 'bun', isNoticeOnly: true, status: 'draft', page: 1 },
    hasConditions: true,
}

const renderList = (list: ArticleList) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, null)
    render(<ArticleListView list={list} />, { wrapper: createQueryWrapper(queryClient) })
}

const getSearchInputs = () => screen.getAllByRole<HTMLInputElement>('searchbox', { name: '글 검색어' })

beforeEach(() => {
    push.mockClear()
    refresh.mockClear()
})

describe('ArticleListView', () => {
    test('목록만 막히면 검색어와 거르기를 남기고 다시 시도하게 한다', async () => {
        renderList({ ...SEARCH_LIST, result: undefined, isSearchLimited: true })

        expect(getSearchInputs().map(({ value }) => value)).toEqual(['bun', 'bun'])
        expect(screen.getByRole('complementary', { name: '글 필터' })).toBeDefined()
        expect(within(screen.getByRole('alert')).getByText('검색을 잠시 쉬어 주세요')).toBeDefined()
        expect(screen.queryByRole('list', { name: /글 목록/ })).toBeNull()

        await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))
        expect(refresh).toHaveBeenCalledTimes(1)
    })

    test('수만 막히면 목록을 그대로 보인다', () => {
        renderList({ ...LIST, query: { ...LIST.query, keyword: 'bun' }, hasConditions: true })

        expect(within(screen.getByRole('list', { name: '글 목록 1페이지' })).getByRole('link', { name: POST.title })).toBeDefined()
        expect(screen.queryByRole('alert')).toBeNull()
    })

    test('검색은 다른 조건을 정해진 순서로 함께 보낸다', () => {
        renderList(SEARCH_LIST)
        const [input] = getSearchInputs()
        fireEvent.change(input, { target: { value: ' 새 글 ' } })
        fireEvent.submit(screen.getAllByRole('search', { name: '글 검색' })[0])

        expect(push).toHaveBeenCalledWith('/article?categoryId=1&tagIds=3&keyword=%EC%83%88%20%EA%B8%80&notice=true&status=draft', { scroll: false })
        const hidden = [...(input.form?.querySelectorAll<HTMLInputElement>('input[type="hidden"]') ?? [])]
        expect(hidden.map(({ name, value }) => `${name}=${value}`)).toEqual(['categoryId=1', 'tagIds=3', 'notice=true', 'status=draft'])
    })

    test('맞는 글이 없으면 상태를 남기고 초기화하는 링크를 보인다', () => {
        renderList({ ...SEARCH_LIST, result: { data: [], pagination: { ...PAGINATION, total: 0, totalPages: 0 } } })

        expect(screen.getByRole('link', { name: '필터 초기화' }).getAttribute('href')).toBe('/article?status=draft')
        expect(screen.queryByRole('navigation', { name: '페이지 이동' })).toBeNull()
    })

    test('글이 하나도 없으면 거르기 없이 빈 안내만 보인다', () => {
        renderList({ ...LIST, scopeTotal: 0, result: { data: [], pagination: { ...PAGINATION, total: 0, totalPages: 0 } } })

        expect(screen.getByText('아직 공개된 글이 없습니다')).toBeDefined()
        expect(screen.queryByRole('search')).toBeNull()
        expect(screen.queryByRole('link', { name: '첫 글 쓰기' })).toBeNull()
    })
})
