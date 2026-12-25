import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    usePathname: () => '/admin/messages/follows',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json({})) }))

const { messageFollowListQuerySchema } = await import('@entities/gumyo/message-follow/message-follow.schema')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { FollowList } = await import('@widgets/gumyo/follow-list/follow-list.client')

const FOLLOW = {
    followerId: '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    followerEmail: 'follower@example.com',
    followingId: '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    followingEmail: 'following@example.com',
    createdAt: '2026-01-01T00:00:00.000Z',
}

const createPage = (follows: readonly object[]) =>
    Response.json({ success: true, data: follows, pagination: { page: 1, limit: 20, total: follows.length, totalPages: 1 } })

const renderList = (search: string, canSeeUsers: boolean) =>
    render(
        <TooltipProvider>
            <FollowList query={parseListQuery(messageFollowListQuerySchema, search)} canListUsers={canSeeUsers} canOpenUsers={canSeeUsers} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

afterEach(() => mock.restore())

test('두 사람의 이메일이 사용자 상세로 이어지고 예전 자료라고 알린다', async () => {
    const calls = stubHub(() => createPage([FOLLOW]))
    renderList('', true)

    const follower = await screen.findByRole('link', { name: FOLLOW.followerEmail })
    expect(follower.getAttribute('href')).toBe(`/admin/users/${FOLLOW.followerId}`)
    expect(screen.getByRole('link', { name: FOLLOW.followingEmail }).getAttribute('href')).toBe(`/admin/users/${FOLLOW.followingId}`)
    expect(screen.getByText('새 팔로우를 만드는 기능이 없어 예전 자료만 있습니다.')).toBeTruthy()
    expect(calls.map(({ path }) => path)).toEqual(['/api/blog/admin/follows?page=1'])
})

test('이메일을 볼 수 없으면 번호 앞 8자를 보이고 사용자 거르기가 없다', async () => {
    stubHub(() => createPage([{ ...FOLLOW, followerEmail: null, followingEmail: null }]))
    renderList('', false)

    expect(await screen.findByText('11111111')).toBeTruthy()
    expect(screen.getByText('22222222')).toBeTruthy()
    expect(screen.queryByText('모든 사용자')).toBeNull()
})

test('비어 있으면 빈 화면, 읽지 못하면 다시 시도를 보인다', async () => {
    stubHub(() => createPage([]))
    const { unmount } = renderList('', false)
    expect(await screen.findByText('팔로우가 없습니다')).toBeTruthy()
    unmount()

    stubHub(() => createErrorResponse(500, 'INTERNAL_SERVER_ERROR', 'down'))
    renderList('', false)
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeTruthy()
})
