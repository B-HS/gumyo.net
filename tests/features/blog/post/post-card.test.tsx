import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { PostCard } from '@features/blog/post/post-card'
import { POST } from '@tests/support/post-fixture'

test('카드는 글로 가고 태그는 카드 링크 밖의 목록이다', () => {
    render(<PostCard post={{ ...POST, categoryName: '개발' }} />)

    const tags = screen.getByRole('list', { name: '태그' })
    expect(within(tags).getByRole('link', { name: '#bun' }).getAttribute('href')).toBe('/article?tagIds=3')
    expect(within(tags).getAllByRole('listitem')).toHaveLength(1)

    const cardLink = screen.getByRole('heading', { level: 3, name: POST.title }).closest('a')
    expect(cardLink?.getAttribute('href')).toBe('/article/7')
    expect(cardLink?.contains(tags)).toBe(false)
})

test('공지, 초안, 숨김을 알리고 발행일이 없으면 고친 날을 보인다', () => {
    render(
        <PostCard
            post={{ ...POST, publishedAt: null, updatedAt: '2026-12-24T15:00:00.000Z', isNotice: true, isPublished: false, isHide: true, tags: [] }}
            titleTag='h2'
        />,
    )

    for (const label of ['NOTICE', '초안', '숨김', '2026.12.25']) expect(screen.getByText(label)).toBeDefined()
    expect(screen.getByRole('heading', { level: 2 })).toBeDefined()
    expect(screen.queryByRole('list', { name: '태그' })).toBeNull()
})
