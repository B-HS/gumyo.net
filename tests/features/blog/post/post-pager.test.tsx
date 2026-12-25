import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PostPager } from '@features/blog/post/post-pager'

const PREV = { postId: 6, title: 'server-side 렌더링', categoryId: 2, categoryName: '개발', publishedAt: '2026-12-24T15:00:00.000Z' }

test('앞 글로 가는 링크에 제목, 카테고리, 날짜가 있고 다음 글이 없으면 알린다', () => {
    render(<PostPager prev={PREV} next={null} orientation='horizontal' />)

    const link = screen.getByRole('link')
    expect(link.getAttribute('href')).toBe('/article/6')
    expect(link.getAttribute('rel')).toBe('prev')
    for (const text of ['이전 글', PREV.title, '개발', '2026.12.25']) expect(link.textContent).toContain(text)
    expect(screen.getByText('server-side').classList.contains('whitespace-nowrap')).toBe(true)
    expect(screen.getByText('가장 최근 글입니다')).toBeDefined()
})
