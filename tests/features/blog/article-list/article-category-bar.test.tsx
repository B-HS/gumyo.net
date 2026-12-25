import { beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ArticleListQuery } from '@features/blog/article-list/article-list-query.type'

const push = mock()

mock.module('next/navigation', () => ({ useRouter: () => ({ push }) }))

const { ArticleCategoryBar } = await import('@features/blog/article-list/article-category-bar.client')

const QUERY: ArticleListQuery = { categoryId: 1, tagIds: [3], keyword: 'bun', isNoticeOnly: false, page: 2 }
const CATEGORIES = [{ id: 1, label: '개발', count: 2 }]
const TAGS = [
    { id: 3, label: 'bun', count: 1 },
    { id: 4, label: 'rust', count: 0 },
]

const renderBar = (categoryRel?: string) => render(<ArticleCategoryBar query={QUERY} categories={CATEGORIES} tags={TAGS} categoryRel={categoryRel} />)
const getCategoryLinks = () => within(screen.getByRole('navigation', { name: '카테고리 필터' })).getAllByRole('link')

beforeEach(() => push.mockClear())

test('고른 카테고리를 다시 누르면 풀리고 다른 조건은 1쪽에서 이어진다', () => {
    renderBar('nofollow')

    expect(getCategoryLinks().map((link) => [link.getAttribute('aria-current'), link.getAttribute('href'), link.getAttribute('rel')])).toEqual([
        [null, '/article?tagIds=3&keyword=bun', 'nofollow'],
        ['true', '/article?tagIds=3&keyword=bun', 'nofollow'],
    ])
})

test('태그를 더하거나 모두 풀면 그 주소로 옮긴다', async () => {
    renderBar()
    expect(getCategoryLinks().map((link) => link.getAttribute('rel'))).toEqual([null, null])
    await act(async () => fireEvent.click(screen.getByRole('combobox', { name: '태그 필터, 1개 선택' })))
    await act(async () => fireEvent.click(screen.getByRole('option', { name: /#rust/ })))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '선택 해제' })))

    expect(push.mock.calls.map(([href]) => href)).toEqual(['/article?categoryId=1&tagIds=3,4&keyword=bun', '/article?categoryId=1&keyword=bun'])
})
