import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PostRow, type PostRowProps } from '@features/board/post-row'

const POST = {
    href: '/boards/qna/1',
    title: '짐은 어디에 맡기나요',
    publishedAt: '2026-12-24T15:30:00.000Z',
    author: '김하늘',
    counts: { comments: { label: '댓글', value: 4 } },
} as const satisfies PostRowProps

const WIDE_SINGLE_HEIGHT = '@min-[48rem]/ledger:h-9'

const readCounts = () => screen.queryAllByText('댓글').map(({ parentElement }) => parentElement?.textContent)

describe('PostRow', () => {
    test('행을 덮는 링크와 작성자 링크가 따로 있다', () => {
        render(<PostRow {...POST} author={<a href='/u/haneul'>김하늘</a>} />)

        expect(screen.getByRole('link', { name: POST.title }).getAttribute('href')).toBe(POST.href)
        expect(screen.getByRole('link', { name: '김하늘' }).closest('.z-10')).not.toBeNull()
    })

    test('댓글이 없으면 좁은 폭의 수만 숨긴다', () => {
        const { rerender } = render(<PostRow {...POST} />)
        expect(readCounts()).toEqual(['댓글4', '댓글4'])

        rerender(<PostRow {...POST} counts={{ comments: { label: '댓글', value: 0 } }} />)
        expect(readCounts()).toEqual(['댓글0'])
    })

    test('받은 수만 그린다', () => {
        render(<PostRow {...POST} counts={{ ...POST.counts, views: { label: '조회', value: 184 } }} />)

        expect(screen.getByText('조회').parentElement?.textContent).toBe('조회184')
        expect(screen.queryByText('좋아요')).toBeNull()
    })

    test('발췌가 빈 글도 발췌가 있는 목록의 높이를 지킨다', () => {
        const { rerender } = render(<PostRow {...POST} excerpt='' />)
        const isSingle = () => screen.getByRole('listitem').classList.contains(WIDE_SINGLE_HEIGHT)
        expect(isSingle()).toBe(false)

        rerender(<PostRow {...POST} />)
        expect(isSingle()).toBe(true)
    })
})
