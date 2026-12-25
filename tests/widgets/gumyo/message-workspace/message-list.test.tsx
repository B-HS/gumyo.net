import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const [replace, refresh, adminDeleteMessageAction, adminRestoreMessageAction] = [mock(), mock(), mock(), mock()]

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/messages',
    useRouter: () => ({ push: mock(), replace, refresh }),
}))
mock.module('@entities/blog-message/blog-message.action', () => ({ adminDeleteMessageAction, adminRestoreMessageAction }))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { messageListSchema, toMessageListQuery } = await import('@widgets/gumyo/message-workspace/message-list-query')
const { MessageWorkspace } = await import('@widgets/gumyo/message-workspace/message-workspace')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const KEPT = {
    id: 'message-1',
    userId: 'user-1',
    userName: '홍길동',
    userEmail: null,
    body: '첫 줄',
    replyToId: null,
    retweetOfId: null,
    likeCount: 0,
    bookmarkCount: 0,
    imageCount: 2,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    deletedAt: null,
}
const DELETED = { ...KEPT, id: 'message-2', userName: '', body: '', imageCount: 0, deletedAt: TIMESTAMP }
const ALL_PERMISSIONS = { canDelete: true, canRestore: true, canListUsers: false, canOpenUsers: false }
const DELETE_NAME = '홍길동의 메시지 삭제'
const RESTORE_NAME = '알 수 없는 사용자의 메시지 되살리기'

const openList = (search = '', props: { selectedId?: string; canDelete?: boolean; canRestore?: boolean } = {}, page = 1) =>
    render(
        <TooltipProvider>
            <MessageWorkspace
                query={parseListQuery(messageListSchema, search)}
                list={{ data: [KEPT, DELETED], pagination: { page, limit: 30, total: 32, totalPages: 2 } }}
                {...ALL_PERMISSIONS}
                {...props}
            />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient()) },
    )

beforeEach(() => {
    ;[replace, refresh, adminDeleteMessageAction, adminRestoreMessageAction].forEach((fake) => fake.mockReset())
    adminDeleteMessageAction.mockImplementation(async (id: string) => ({ success: true, data: { id, deletedAt: TIMESTAMP } }))
    adminRestoreMessageAction.mockImplementation(async (id: string) => ({ success: true, data: { id, deletedAt: null } }))
})

afterEach(() => mock.restore())

test('주소의 조건을 hub 의 이름으로 바꾸고 틀린 값은 뺀다', () => {
    const read = (search: string) => toMessageListQuery(parseListQuery(messageListSchema, search))

    expect(read('q=글&deleted=only&kind=reply&userId=user-1&page=2')).toEqual({
        keyword: '글',
        deleted: 'only',
        kind: 'reply',
        userId: 'user-1',
        page: 2,
    })
    expect(read('deleted=all&kind=quote&page=0')).toEqual({ keyword: undefined, page: 1 })
})

test('행의 링크는 조건과 쪽을 유지하고 고른 행만 현재로 표시한다', () => {
    openList('q=줄&page=2', { selectedId: KEPT.id }, 2)

    const [kept, deleted] = [/홍길동/, /알 수 없는 사용자/].map((name) => screen.getByRole('link', { name }))
    const url = new URL(kept?.getAttribute('href') ?? '', 'https://site.test')
    expect(url.pathname).toBe('/admin/messages/message-1')
    expect(Object.fromEntries(url.searchParams)).toEqual({ q: '줄', page: '2' })
    expect(kept?.getAttribute('aria-current')).toBe('page')
    expect(deleted?.hasAttribute('aria-current')).toBe(false)
    expect(screen.getByText('31–32')).toBeTruthy()
    expect(screen.getByText('삭제됨')).toBeTruthy()
    expect(screen.getByRole('heading', { name: '메시지를 고르세요' })).toBeTruthy()
})

test('삭제는 묻지 않고 보내며 알림에서 되돌린다', async () => {
    openList()

    fireEvent.click(screen.getByRole('button', { name: DELETE_NAME }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledTimes(1))
    expect(adminDeleteMessageAction.mock.calls).toEqual([[KEPT.id]])

    const [message, options] = toast.showSuccess.mock.calls[0] ?? []
    expect(message).toBe('메시지를 삭제했습니다.')
    options.action.onClick()
    await waitFor(() => expect(toast.showSuccess).toHaveBeenLastCalledWith('메시지를 되살렸습니다.'))
    expect(adminRestoreMessageAction.mock.calls).toEqual([[KEPT.id]])
})

test('이미 지워진 메시지면 알리고 목록을 다시 읽는다', async () => {
    adminDeleteMessageAction.mockImplementation(async () => ({ success: false, error: { code: 'NOT_FOUND', message: 'gone', status: 404 } }))
    openList()

    fireEvent.click(screen.getByRole('button', { name: DELETE_NAME }))
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('이미 없는 항목입니다.'))
    expect(refresh).toHaveBeenCalledTimes(1)
})

test('권한이 없으면 그 버튼이 없고, 되살릴 수 없으면 알림에 되돌리기가 없다', async () => {
    const { unmount } = openList('', { canDelete: false })
    expect(screen.queryByRole('button', { name: DELETE_NAME })).toBeNull()
    expect(screen.getByRole('button', { name: RESTORE_NAME })).toBeTruthy()
    unmount()

    openList('', { canRestore: false })
    expect(screen.queryByRole('button', { name: RESTORE_NAME })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: DELETE_NAME }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('메시지를 삭제했습니다.', undefined))
})

test('끝을 넘은 쪽은 마지막 쪽으로 바꾼다', () => {
    openList('kind=post&page=9', {}, 9)
    expect(replace).toHaveBeenCalledWith('/admin/messages?kind=post&page=2', { scroll: false })
})
