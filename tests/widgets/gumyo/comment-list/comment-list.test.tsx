import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const [refresh, replace, adminHideCommentAction, adminDeleteCommentAction] = [mock(), mock(), mock(), mock()]

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/blog/comments',
    useRouter: () => ({ push: mock(), replace, refresh }),
}))
mock.module('@entities/post-comment/post-comment.action', () => ({ adminHideCommentAction, adminDeleteCommentAction }))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { commentListSchema } = await import('@widgets/gumyo/comment-list/comment-list-query')
const { CommentTable } = await import('@widgets/gumyo/comment-list/comment-table.client')

const TIMESTAMP = '2026-12-25T00:30:00.000Z'
const SECRET_NOTE = '작성자가 비밀로 쓴 댓글이라 다른 방문자에게는 계속 보이지 않습니다.'
const VISIBLE = {
    commentId: 1,
    postId: 7,
    postTitle: '첫 글',
    userId: 'user-1',
    userName: '홍길동',
    userEmail: 'member@example.com',
    comment: '보이는 댓글',
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    isHide: false,
    isModerated: false,
    isSecret: false,
}
const SECRET = { ...VISIBLE, commentId: 2, comment: '비밀 댓글', isHide: true, isSecret: true }
const HIDDEN_SECRET = { ...SECRET, commentId: 3, comment: '숨긴 비밀 댓글', isModerated: true }
const ORPHAN = { ...VISIBLE, commentId: 4, comment: '남은 댓글', postTitle: null, userName: '', userEmail: null }

const createFailure = (code: string, status: number) => ({ success: false, error: { code, message: code, status } })

const openList = (search = '', props: Partial<ComponentProps<typeof CommentTable>> = {}) => {
    const comments = [VISIBLE, SECRET, HIDDEN_SECRET, ORPHAN]
    render(
        <TooltipProvider>
            <CommentTable
                query={parseListQuery(commentListSchema, search)}
                comments={comments}
                pagination={{ page: 1, limit: 20, total: comments.length, totalPages: 1 }}
                chosenTitle={null}
                blogOrigin='https://blog.example.com'
                canManage
                canReadPosts
                canListUsers={false}
                canOpenUsers={false}
                {...props}
            />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
}

const getRow = (comment: string) => screen.getByRole('row', { name: new RegExp(`^${comment}`) })
const openMenu = async (commentId: number) => {
    const trigger = screen.getByRole('button', { name: new RegExp(`의 댓글 ${commentId} 관리$`) })
    await act(async () => fireEvent.keyDown(trigger, { key: 'ArrowDown' }))
}
const pressItem = async (name: string) => act(async () => fireEvent.click(screen.getByRole('menuitem', { name })))
const askDelete = async (commentId: number) => {
    await openMenu(commentId)
    await pressItem('삭제')
    return screen.findByRole('alertdialog')
}

beforeEach(() => [refresh, replace, adminHideCommentAction, adminDeleteCommentAction].forEach((fake) => fake.mockReset()))
afterEach(() => mock.restore())

test('보임, 비밀, 숨김을 나누고 지운 글에는 링크가 없다', () => {
    openList()

    expect(within(getRow('보이는 댓글')).getByText('보임')).toBeTruthy()
    expect(within(getRow('비밀 댓글')).getByText('비밀')).toBeTruthy()
    expect(within(getRow('숨긴 비밀 댓글')).getByText('숨김')).toBeTruthy()
    expect(within(getRow('보이는 댓글')).getByRole('link', { name: '첫 글' }).getAttribute('href')).toBe('https://blog.example.com/article/7')
    expect(within(getRow('보이는 댓글')).getByRole('link', { name: '첫 글 이 글의 댓글만' }).getAttribute('href')).toBe(
        '/admin/blog/comments?postId=7',
    )
    expect(within(getRow('남은 댓글')).getByText('지운 글')).toBeTruthy()
    expect(within(getRow('남은 댓글')).queryByRole('link')).toBeNull()
})

test('작성자의 비밀 댓글도 숨길 수 있고, 풀어도 비밀이면 알린다', async () => {
    adminHideCommentAction.mockImplementation(async (commentId: number, _postId: number, isHide: boolean) => ({
        success: true,
        data: { commentId, isHide: true, isModerated: isHide },
    }))
    openList()

    await openMenu(2)
    await pressItem('숨기기')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('댓글을 숨겼습니다.'))

    await openMenu(3)
    await pressItem('숨김 풀기')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith(`숨김을 풀었습니다. ${SECRET_NOTE}`))
    expect(adminHideCommentAction.mock.calls).toEqual([
        [2, 7, true],
        [3, 7, false],
    ])
})

test('삭제는 작성자와 본문을 보이고 확인한 뒤에만 보낸다', async () => {
    adminDeleteCommentAction.mockResolvedValue({ success: true, data: { commentId: 1 } })
    openList()

    const dialog = await askDelete(1)
    expect(dialog.textContent).toContain('member@example.com: "보이는 댓글"')
    expect(adminDeleteCommentAction).not.toHaveBeenCalled()

    fireEvent.click(within(dialog).getByRole('button', { name: '삭제' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('댓글을 삭제했습니다.'))
    expect(adminDeleteCommentAction.mock.calls).toEqual([[1, 7]])
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})

test.each([
    ['권한이 없으면 창이 남는다', createFailure('FORBIDDEN', 403), '권한이 없습니다.', true],
    ['이미 없으면 창을 닫고 다시 읽는다', createFailure('BLOG_COMMENT_NOT_FOUND', 404), '이미 없는 항목입니다.', false],
])('삭제하지 못할 때 %s', async (_, failure, message, isOpen) => {
    adminDeleteCommentAction.mockResolvedValue(failure)
    openList()

    fireEvent.click(within(await askDelete(1)).getByRole('button', { name: '삭제' }))
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith(message))
    await waitFor(() => expect(screen.queryByRole('alertdialog') !== null).toBe(isOpen))
    expect(refresh).toHaveBeenCalledTimes(isOpen ? 0 : 1)
})

test('바꿀 권한이 없으면 메뉴가 없다', () => {
    openList('', { canManage: false })

    expect(screen.queryByRole('button', { name: /관리$/ })).toBeNull()
    expect(screen.getAllByRole('button', { name: /빠른 보기$/ })).toHaveLength(4)
})

test('결과가 없어도 고른 글과 사용자의 조건이 보이고, 잘못된 글 번호는 버린다', () => {
    openList('postId=7&userId=user-1&isHide=true', { comments: [], chosenTitle: '첫 글' })

    expect(screen.getByText('글: 첫 글')).toBeTruthy()
    expect(screen.getByText('사용자: 고른 사용자')).toBeTruthy()
    expect(screen.getByRole('link', { name: '글 조건 빼기' }).getAttribute('href')).toBe('/admin/blog/comments?userId=user-1&isHide=true')
    expect(['abc', '0', '1.5', '2147483648'].map((postId) => commentListSchema.parse({ postId }).postId)).toEqual(Array(4).fill(undefined))
})

test('빠른 보기는 줄바꿈이 있는 전문과 비밀 안내를 보인다', async () => {
    const comment = '첫 줄\n둘째 줄'
    openList('', { comments: [{ ...SECRET, comment }] })

    fireEvent.click(screen.getByRole('button', { name: '홍길동의 댓글 2 빠른 보기' }))
    const panel = await screen.findByRole('dialog')
    expect(panel.querySelector('[data-slot=plain-text]')?.textContent).toBe(comment)
    expect(within(panel).getByText(SECRET_NOTE)).toBeTruthy()
})

test('마지막 쪽을 넘긴 주소는 마지막 쪽으로 바꾼다', () => {
    openList('page=9', { comments: [] })

    expect(replace).toHaveBeenCalledWith('/admin/blog/comments', { scroll: false })
})
