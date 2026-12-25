import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { CommentSection } from '@features/comment/comment-section'

const renderSection = (props: Partial<ComponentProps<typeof CommentSection>> = {}) =>
    render(
        <CommentSection
            title='댓글'
            state='ready'
            loadingLabel='댓글을 불러오는 중'
            error={<p>불러오지 못했습니다</p>}
            empty={<p>아직 댓글이 없습니다</p>}
            form={<form aria-label='댓글 쓰기' />}
            {...props}>
            <li>첫 댓글</li>
        </CommentSection>,
    )

describe('CommentSection', () => {
    test('구역과 목록의 이름이 제목이고 폼이 목록보다 앞에 있다', () => {
        renderSection({ count: 1, countUnit: '개', id: 'comments' })
        const list = screen.getByRole('list', { name: '댓글' })
        const form = screen.getByRole('form', { name: '댓글 쓰기' })

        expect(screen.getByRole('region', { name: '댓글' }).id).toBe('comments')
        expect(screen.getByRole('heading', { level: 2, name: '댓글' })).toBeDefined()
        expect(form.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0)
    })

    test('불러오는 중, 실패, 빈 목록은 목록 자리만 바꾸고 폼은 남긴다', () => {
        const { unmount } = renderSection({ state: 'loading' })
        expect(screen.getByRole('status', { name: '댓글을 불러오는 중' }).getAttribute('aria-busy')).toBe('true')
        expect(screen.queryByText('첫 댓글')).toBeNull()
        unmount()

        renderSection({ state: 'error' })
        expect(screen.getByText('불러오지 못했습니다')).toBeDefined()
        expect(screen.queryByRole('list')).toBeNull()
        expect(screen.getByRole('form')).toBeDefined()
    })

    test('쪽을 바꾸는 동안 이전 댓글을 남기고 쪽 이동은 흐려지는 구역 밖에 둔다', () => {
        renderSection({ isRefreshing: true, footer: <nav aria-label='댓글 쪽 이동' /> })
        const region = screen.getByText('첫 댓글').closest('[aria-busy="true"]')

        expect(region?.contains(screen.getByRole('navigation'))).toBe(false)
    })
})
