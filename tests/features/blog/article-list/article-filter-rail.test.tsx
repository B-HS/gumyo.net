import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { ArticleFilterRail } from '@features/blog/article-list/article-filter-rail'

const QUERY: ArticleListQuery = { tagIds: [], isNoticeOnly: false, page: 2 }
const CATEGORIES = [
    { id: 1, label: '개발', count: 2 },
    { id: 2, label: '일상', count: 0 },
]
const TAGS = Array.from({ length: 11 }, (_, index) => ({ id: index + 1, label: `tag${index + 1}`, count: 1 }))

const renderRail = (query: ArticleListQuery, categoryRel?: string) =>
    render(<ArticleFilterRail query={query} categories={CATEGORIES} tags={TAGS} categoryRel={categoryRel} />)

const getCategoryLinks = () => within(screen.getByRole('region', { name: '카테고리' })).getAllByRole('link')
const getTagLinks = () => within(screen.getByRole('list', { name: '태그 필터' })).getAllByRole('link')
const readAttribute = (links: readonly HTMLElement[], name: string) => [...new Set(links.map((link) => link.getAttribute(name)))]

describe('ArticleFilterRail', () => {
    test('카테고리의 rel 은 받은 값을 따르고 태그와 해제는 언제나 nofollow 다', () => {
        const { unmount } = renderRail(QUERY)
        expect(readAttribute(getCategoryLinks(), 'rel')).toEqual([null])
        expect(readAttribute(getTagLinks(), 'rel')).toEqual(['nofollow'])
        unmount()

        renderRail({ ...QUERY, tagIds: [1] }, 'nofollow')
        expect(readAttribute(getCategoryLinks(), 'rel')).toEqual(['nofollow'])
        expect(readAttribute([...getTagLinks(), screen.getByRole('link', { name: '태그 선택 해제' })], 'rel')).toEqual(['nofollow'])
    })

    test('고른 줄은 true 로 알리고 다시 누르면 풀린다. 0이 된 줄도 남는다', () => {
        renderRail({ ...QUERY, categoryId: 1 })

        expect(getCategoryLinks().map((link) => [link.textContent, link.getAttribute('aria-current'), link.getAttribute('href')])).toEqual([
            ['전체', null, '/article'],
            ['개발2', 'true', '/article'],
            ['일상0', null, '/article?categoryId=2'],
        ])
    })

    test('태그를 열 개 고르면 나머지를 막는다', () => {
        renderRail({ ...QUERY, tagIds: TAGS.slice(0, 10).map(({ id }) => id) })

        expect(getTagLinks().map((link) => link.getAttribute('aria-current'))).toEqual([...Array(10).fill('true'), null])
        expect(getTagLinks().map((link) => link.getAttribute('aria-disabled'))).toEqual([...Array(10).fill(null), 'true'])
    })
})
