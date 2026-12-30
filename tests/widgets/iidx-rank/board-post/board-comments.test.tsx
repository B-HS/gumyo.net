import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import * as navigation from 'next/navigation'
import type { Comment } from '@entities/iidx-rank/board/board.dto'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createPagination } from '@tests/support/create-pagination'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const POST_ID = '11111111-1111-4111-8111-111111111111'
const PATHNAME = `/board/${POST_ID}`

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const originalFetch = globalThis.fetch
const originalUrl = window.location.href
const block = mock(async () => true)
const canBlock = mock<(author: { handle: string }) => boolean>(() => false)
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))
mock.module('next/navigation', () => ({ ...navigation, useSearchParams: () => new URLSearchParams(window.location.search) }))
mock.module('@entities/iidx-rank/block/use-author-block', () => ({ useAuthorBlock: () => ({ canBlock, block, isBlocking: false }) }))
mock.module('@widgets/iidx-rank/auth/auth-dialog', () => ({ AuthDialog: ({ children }: ComponentProps<'div'>) => children }))
const { showError } = setUpFakeToast()

const { BoardComments } = await import('@widgets/iidx-rank/board-post/board-comments')

const createComment = (index: number, comment: Partial<Comment> = {}): Comment => ({
    id: `22222222-2222-4222-8222-${String(index).padStart(12, '0')}`,
    author: { handle: `user_${index}`, name: `이름 ${index}`, avatarUrl: null, isPublic: true },
    content: `댓글 ${index}`,
    createdAt: '2026-12-25T00:30:00.000Z',
    canDelete: false,
    ...comment,
})
const respondList = (comments: Comment[], total = comments.length, page = 1) =>
    createDataResponse({ comments, pagination: createPagination({ page, limit: 30, total }) })
const answer = (list: () => Response, write: () => Response = list) =>
    request.mockImplementation(async (_input, init) => ((init?.method ?? 'GET') === 'GET' ? list() : write()))
const open = (search = '', viewerId: string | null = 'viewer') => {
    window.history.replaceState(null, '', `${PATHNAME}${search}`)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<BoardComments postId={POST_ID} viewerId={viewerId} />, { wrapper: createQueryWrapper(queryClient) })
}
const submit = async (text: string) => {
    const field = await screen.findByLabelText(ko.board.commentFormLabel)
    fireEvent.change(field, { target: { value: text } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: ko.board.commentSubmit })))
    return field
}
const deleteFirst = async () => {
    fireEvent.click(await screen.findByRole('button', { name: ko.board.commentDelete }))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: ko.board.commentDelete })))
}

beforeEach(() => {
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
    canBlock.mockImplementation(() => false)
})
afterEach(() => {
    request.mockReset()
    globalThis.fetch = originalFetch
    window.history.replaceState(null, '', originalUrl)
})

test('댓글을 쓰면 첫 쪽으로 옮기고 다른 쿼리와 방문 기록의 수는 그대로다', async () => {
    answer(
        () => respondList([createComment(1)], 31, 2),
        () => createDataResponse(createComment(2)),
    )
    open('?ref=home&comments=2')
    const historyLength = window.history.length
    const field = await submit('  새 댓글  ')

    await waitFor(() => expect(window.location.search).toBe('?ref=home'))
    expect(window.history.length).toBe(historyLength)
    expect(field).toHaveProperty('value', '')
    const post = request.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(post?.[1]?.body).toBe(JSON.stringify({ content: '새 댓글' }))
})

test('너무 자주 써서 거절되면 이유를 폼에 보이고 쓴 글을 남긴다', async () => {
    answer(
        () => respondList([]),
        () => createErrorResponse(429, 'RATE_LIMITED', '제한'),
    )
    open('?comments=2')
    const field = await submit('막힌 댓글')

    expect(await screen.findByText(ko.board.errorRateLimited)).toBeTruthy()
    expect(field).toHaveProperty('value', '막힌 댓글')
    expect(window.location.search).toBe('?comments=2')
    expect(showError).not.toHaveBeenCalled()
})

test('쪽 이동은 뒤로 돌아올 수 있게 방문 기록을 남긴다', async () => {
    answer(() => respondList([createComment(1)], 31))
    open()
    const historyLength = window.history.length
    fireEvent.click(await screen.findByRole('button', { name: PAGE_NAV_TEXT.ko.next }))

    expect(window.location.search).toBe('?comments=2')
    expect(window.history.length).toBe(historyLength + 1)
})

test('마지막 쪽의 하나 남은 댓글을 지우면 앞 쪽으로 간다', async () => {
    answer(
        () => respondList([createComment(1, { canDelete: true })], 31, 2),
        () => createDataResponse({ id: createComment(1).id }),
    )
    open('?comments=2')
    await deleteFirst()

    await waitFor(() => expect(window.location.search).toBe(''))
})

test('지우지 못하면 창과 댓글이 남고 쪽도 그대로다', async () => {
    answer(
        () => respondList([createComment(1, { canDelete: true })], 31, 2),
        () => createErrorResponse(500, 'INTERNAL_ERROR', '실패'),
    )
    open('?comments=2')
    await deleteFirst()

    await waitFor(() => expect(showError.mock.calls).toEqual([[ko.board.commentDeleteError]]))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(screen.getByText('댓글 1')).toBeTruthy()
    expect(window.location.search).toBe('?comments=2')
})

test('차단할 수 있는 댓글에만 더보기가 있고 권한이 있으면 삭제가 함께 나온다', async () => {
    canBlock.mockImplementation(({ handle }) => handle === 'user_1')
    answer(() => respondList([createComment(1, { canDelete: true }), createComment(2)]))
    open()

    fireEvent.keyDown(await screen.findByRole('button', { name: ko.board.commentMenu }), { key: 'Enter' })
    expect((await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent)).toEqual([ko.board.block, ko.board.commentDelete])
})

test('로그인하지 않으면 폼 대신 안내가 나오고 지우는 버튼이 없다', async () => {
    answer(() => respondList([createComment(1, { canDelete: true })]))
    open('', null)

    expect(await screen.findByText('댓글 1')).toBeTruthy()
    expect(screen.getByText(ko.board.commentSignInPrompt)).toBeTruthy()
    expect(screen.getByRole('button', { name: ko.navigation.signIn })).toBeTruthy()
    expect(screen.queryByLabelText(ko.board.commentFormLabel)).toBeNull()
    expect(screen.queryByRole('button', { name: ko.board.commentDelete })).toBeNull()
})

test('댓글이 없는 글과 범위를 넘은 쪽을 다르게 안내한다', async () => {
    answer(() => respondList([], 5, 9))
    open('?comments=9')

    expect(await screen.findByText(ko.board.commentsPageEmpty)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: ko.board.firstPage }))
    expect(window.location.search).toBe('')
})

test('불러오지 못하면 다시 시도할 수 있다', async () => {
    request.mockImplementationOnce(async () => createErrorResponse(500, 'INTERNAL_ERROR', '실패'))
    answer(() => respondList([]))
    open()

    expect((await screen.findByRole('alert')).textContent).toContain(ko.board.commentsLoadError)
    fireEvent.click(screen.getByRole('button', { name: ko.common.retry }))
    expect(await screen.findByText(ko.board.commentsEmpty)).toBeTruthy()
})
