import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { PostListItem } from '@entities/post/post.schema'
import { ArticleLedgerRow } from '@features/blog/article-list/article-ledger-row'
import { POST } from '@tests/support/post-fixture'

const getHref = () => screen.getByRole('link', { name: POST.title }).getAttribute('href')

test.each<[string, Partial<PostListItem>, string]>([
    ['공개 글', {}, '/article/7'],
    ['초안', { status: 'draft', publishedAt: null }, '/edit/7'],
    ['예약', { status: 'scheduled' }, '/edit/7'],
    ['작업본', { hasDraft: true }, '/edit/7'],
    ['숨김', { isHide: true }, '/preview/7'],
])('%s 은 볼 수 있는 화면으로 간다', (label, changes, href) => {
    render(<ArticleLedgerRow post={{ ...POST, ...changes }} />)

    expect(getHref()).toBe(href)
    if (label !== '공개 글') expect(screen.getByText(new RegExp(`^${label}`))).toBeDefined()
})

test('검색 중에는 찾은 곳의 글을 발췌 자리에 보인다', () => {
    const { rerender } = render(<ArticleLedgerRow post={POST} />)
    expect(screen.getByText(POST.excerpt)).toBeDefined()

    rerender(<ArticleLedgerRow post={{ ...POST, match: { in: 'body', excerpt: '찾은 문장' } }} />)
    expect(screen.getByText('찾은 문장')).toBeDefined()
    expect(screen.queryByText(POST.excerpt)).toBeNull()
})

test('태그는 셋까지 링크로 두고 나머지는 수로 알린다', () => {
    render(<ArticleLedgerRow post={{ ...POST, tags: [1, 2, 3, 4, 5].map((tagId) => ({ tagId, tag: `tag${tagId}` })) }} />)

    const links = within(screen.getByRole('list', { name: '태그' })).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/article?tagIds=1', '/article?tagIds=2', '/article?tagIds=3'])
    expect(screen.getByText('태그 2개 더')).toBeDefined()
})
