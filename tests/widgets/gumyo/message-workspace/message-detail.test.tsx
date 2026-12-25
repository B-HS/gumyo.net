import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { AdminMessageDetail } from '@entities/blog-message/blog-message.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const [refresh, adminDeleteMessageAction, adminRestoreMessageAction] = [mock(), mock(), mock()]

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock(), replace: mock(), refresh }) }))
mock.module('@entities/blog-message/blog-message.action', () => ({ adminDeleteMessageAction, adminRestoreMessageAction }))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { messageListSchema } = await import('@widgets/gumyo/message-workspace/message-list-query')
const { MessageDetail } = await import('@widgets/gumyo/message-workspace/message-detail.client')
const { readMessageNeighbors } = await import('@widgets/gumyo/message-workspace/read-message-neighbors')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const MESSAGE: AdminMessageDetail = {
    id: 'message-2',
    userId: 'user-1',
    userName: '홍길동',
    userEmail: null,
    body: '첫 줄\n둘째 줄',
    replyToId: null,
    retweetOfId: null,
    likeCount: 0,
    bookmarkCount: 0,
    imageCount: 0,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    deletedAt: null,
    images: [],
    likes: [],
    bookmarks: [],
    original: null,
}
const ORIGINAL = { id: 'message-9', userId: 'user-2', userName: '김철수', body: '원래 본문', createdAt: TIMESTAMP, deletedAt: null }
const NEIGHBORS = { previous: '/admin/messages/message-1', next: '/admin/messages/message-3', position: { index: 2, total: 3 } }
const NO_NEIGHBORS = { previous: null, next: null, position: null }
const PERMISSIONS = { canDelete: true, canRestore: true, canOpenUsers: true }

const createDetail = (
    message: Partial<AdminMessageDetail> = {},
    props: Partial<typeof PERMISSIONS & { neighbors: typeof NEIGHBORS | typeof NO_NEIGHBORS }> = {},
) => (
    <TooltipProvider>
        <MessageDetail
            message={{ ...MESSAGE, ...message }}
            images={[]}
            query={parseListQuery(messageListSchema, 'q=줄&page=2')}
            neighbors={NEIGHBORS}
            {...PERMISSIONS}
            {...props}
        />
    </TooltipProvider>
)
const openDetail = (...args: Parameters<typeof createDetail>) => render(createDetail(...args), { wrapper: createQueryWrapper(new QueryClient()) })

const createList = (ids: string[], page: number) => ({
    data: ids.map((id) => ({ ...MESSAGE, id })),
    pagination: { page, limit: 2, total: 5, totalPages: 3 },
})

beforeEach(() => {
    ;[refresh, adminDeleteMessageAction, adminRestoreMessageAction].forEach((fake) => fake.mockReset())
    adminDeleteMessageAction.mockImplementation(async (id: string) => ({ success: true, data: { id, deletedAt: TIMESTAMP } }))
    adminRestoreMessageAction.mockImplementation(async (id: string) => ({ success: true, data: { id, deletedAt: null } }))
})

afterEach(() => mock.restore())

test('쪽의 끝에서는 옆 쪽을 읽고 그 쪽의 주소로 잇는다', async () => {
    const query = parseListQuery(messageListSchema, 'kind=post&page=2')
    const readPage = mock(async (page: number) => createList(page === 1 ? ['a', 'b'] : ['e'], page))
    const read = (messageId: string) => readMessageNeighbors({ messageId, query, list: createList(['c', 'd'], 2), readPage })

    expect(await read('c')).toEqual({
        previous: '/admin/messages/b?kind=post',
        next: '/admin/messages/d?kind=post&page=2',
        position: { index: 3, total: 5 },
    })
    expect(await read('d')).toEqual({
        previous: '/admin/messages/c?kind=post&page=2',
        next: '/admin/messages/e?kind=post&page=3',
        position: { index: 4, total: 5 },
    })
    expect(readPage.mock.calls).toEqual([[1], [3]])
    expect(await read('z')).toEqual(NO_NEIGHBORS)
})

test('삭제와 되살리기는 열린 메시지의 번호로 보낸다', async () => {
    const { rerender } = openDetail()
    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledTimes(1))
    expect(adminDeleteMessageAction.mock.calls).toEqual([[MESSAGE.id]])

    rerender(createDetail({ deletedAt: TIMESTAMP }, { neighbors: NO_NEIGHBORS }))
    expect(screen.getByText('삭제됨')).toBeTruthy()
    expect(screen.getByRole('link', { name: '다음 항목' }).getAttribute('href')).toBe(NEIGHBORS.next)
    fireEvent.click(screen.getByRole('button', { name: '되살리기' }))
    await waitFor(() => expect(adminRestoreMessageAction.mock.calls).toEqual([[MESSAGE.id]]))
})

test('권한이 없으면 삭제와 되살리기가 없다', () => {
    const { rerender } = openDetail({}, { canDelete: false })
    expect(screen.queryByRole('button', { name: '삭제' })).toBeNull()

    rerender(createDetail({ deletedAt: TIMESTAMP }, { canRestore: false }))
    expect(screen.queryByRole('button', { name: '되살리기' })).toBeNull()
})

test('원래 글은 답글과 다시 올린 글에만 있고 지워진 사실을 알린다', () => {
    const { rerender } = openDetail()
    expect(screen.queryByText(/원래 글/)).toBeNull()

    rerender(createDetail({ replyToId: ORIGINAL.id, original: { ...ORIGINAL, deletedAt: TIMESTAMP } }))
    expect(screen.getByRole('region', { name: '답글을 단 원래 글' }).textContent).toContain('삭제됨')
    expect(screen.getByRole('link', { name: '원래 글 열기' }).getAttribute('href')).toStartWith('/admin/messages/message-9?')

    rerender(createDetail({ retweetOfId: ORIGINAL.id, original: null }))
    expect(screen.getByRole('region', { name: '다시 올린 원래 글' }).textContent).toContain('완전히 지워져')
})

test('좋아요는 접혀 있고 펼치면 받은 만큼의 사람이 나온다', () => {
    openDetail({ likeCount: 120, likes: [{ userId: 'user-2', userName: '김철수', userEmail: null, createdAt: TIMESTAMP }] })
    expect(screen.queryByText('김철수')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /좋아요/ }))
    expect(screen.getByRole('link', { name: '김철수' }).getAttribute('href')).toBe('/admin/users/user-2')
    expect(screen.getByText('최근 1명만 보입니다.')).toBeTruthy()
    expect(screen.getByRole('button', { name: /북마크/ }).hasAttribute('disabled')).toBe(true)
})
