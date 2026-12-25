import { beforeEach, expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { PostAdminMenuProps } from '@widgets/post/post-admin-menu.client'

const useViewer = mock()
const PostAdminMenu = mock<(props: PostAdminMenuProps) => null>(() => null)
const sessionQuery = await import('@entities/auth/session.query')
mock.module('@entities/auth/session.query', () => ({ ...sessionQuery, useViewer }))
mock.module('@widgets/post/post-admin-menu.client', () => ({ PostAdminMenu }))

const { PostDetailAdminCells } = await import('@widgets/blog/post-detail/post-detail-admin-cells.client')

const FLAGS = { isNotice: true, isComment: false, isHide: false }

beforeEach(() => PostAdminMenu.mockClear())

test.each(['pending', 'guest', 'user'])('%s 에게는 관리 칸이 없다', (status) => {
    useViewer.mockReturnValue({ status, user: null })
    const { container } = render(<PostDetailAdminCells post={{ postId: 7, commentCount: 3, ...FLAGS }} />)

    expect(container.innerHTML).toBe('')
    expect(PostAdminMenu).not.toHaveBeenCalled()
})

test('관리자에게는 편집 링크가 있고 지우면 목록, 숨기면 미리보기로 간다', () => {
    useViewer.mockReturnValue({ status: 'admin', user: { id: 'a' } })
    render(<PostDetailAdminCells post={{ postId: 7, commentCount: 3, ...FLAGS }} />)

    expect(screen.getByRole('link', { name: '글 수정' }).getAttribute('href')).toBe('/edit/7')
    expect(PostAdminMenu.mock.calls[0]?.[0]).toEqual({
        postId: 7,
        initialFlags: FLAGS,
        commentCount: 3,
        deletedRedirectPath: '/article',
        hiddenRedirectPath: '/preview/7',
    })
})
