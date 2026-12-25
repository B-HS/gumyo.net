import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({ usePathname: () => '/admin/users', useRouter: () => ({ push: mock(), replace }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json({})) }))

const { userListQuerySchema } = await import('@entities/gumyo/user/user.schema')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { UserList } = await import('@widgets/gumyo/user-list/user-list.client')

const TOTAL = 21
const LIMIT = 20
const USER = {
    id: 'user-1',
    email: 'member@example.com',
    name: '홍길동',
    image: null,
    roles: ['editor', 'operator'],
    banned: false,
    banReason: null,
    banExpires: null,
    timezone: 'Asia/Seoul',
    storageQuotaBytes: 1024 ** 3,
    storageUsedBytes: 1024 ** 2,
    lastSessionAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
}
const BANNED = { ...USER, id: 'user-2', email: 'banned@example.com', banned: true, banReason: 'No reason', banExpires: '2999-01-01T00:00:00.000Z' }
const EXPIRED = { ...BANNED, id: 'user-3', email: 'expired@example.com', banExpires: '2020-01-01T00:00:00.000Z' }

const createPage = (users: readonly (typeof USER | typeof BANNED)[], { path }: HubCall) =>
    Response.json({
        success: true,
        data: users,
        pagination: { page: Number(new URLSearchParams(path.split('?')[1]).get('page')), limit: LIMIT, total: TOTAL, totalPages: 2 },
    })

const renderList = (search: string, canOpenUsers = true) =>
    render(
        <TooltipProvider>
            <UserList query={parseListQuery(userListQuerySchema, search)} canOpenUsers={canOpenUsers} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

const getRow = (email: string) => {
    const row = screen.getByText(email).closest('tr')
    if (row === null) throw new Error(`${email} 행이 없다`)
    return within(row)
}

beforeEach(() => replace.mockClear())

afterEach(() => mock.restore())

test('주소의 조건으로 읽고, 상세 링크와 빠른 보기가 그 조건과 쪽을 싣는다', async () => {
    const calls = stubHub((call) => createPage([USER], call))
    renderList('q=100%25_a&role=editor&banned=false&page=2')

    const link = await screen.findByRole('link', { name: USER.email })
    const params = new URLSearchParams(calls[0]?.path.split('?')[1])
    expect(Object.fromEntries(params)).toEqual({ q: '100%_a', role: 'editor', banned: 'false', page: '2' })

    const href = link.getAttribute('href') ?? ''
    expect(href.startsWith('/admin/users/user-1?list=')).toBe(true)
    const list = new URLSearchParams(new URLSearchParams(href.split('?')[1]).get('list') ?? '')
    expect(Object.fromEntries(list)).toEqual({ q: '100%_a', role: 'editor', banned: 'false', page: '2' })

    expect(screen.getByRole('link', { name: '역할 조건 빼기' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '차단 조건 빼기' })).toBeTruthy()
    expect(getRow(USER.email).getByText('편집자')).toBeTruthy()
    expect(getRow(USER.email).getByText('운영자')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: `${USER.email} 빠른 보기` }))
    expect(within(screen.getByRole('dialog')).getByRole('link', { name: '전체 보기' }).getAttribute('href')).toBe(href)
})

test('기간이 지난 차단은 정상으로 보이고, 남은 차단만 사유와 만료를 보인다', async () => {
    stubHub((call) => createPage([BANNED, EXPIRED], call))
    renderList('')

    await screen.findByText(BANNED.email)
    expect(getRow(BANNED.email).getByText('차단')).toBeTruthy()
    expect(getRow(EXPIRED.email).getByText('정상')).toBeTruthy()
    expect(getRow(EXPIRED.email).queryByText('차단')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: `${BANNED.email} 빠른 보기` }))
    expect(screen.getByRole('dialog').textContent).toContain('사유 없음')
})

test('상세를 볼 권한이 없으면 링크가 없다', async () => {
    stubHub((call) => createPage([USER], call))
    renderList('', false)

    await screen.findByText(USER.email)
    expect(screen.queryByRole('link', { name: USER.email })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: `${USER.email} 빠른 보기` }))
    expect(within(screen.getByRole('dialog')).queryByRole('link')).toBeNull()
})

test('끝을 넘은 쪽은 마지막 쪽으로 옮기고, 읽지 못하면 다시 시도를 보인다', async () => {
    stubHub((call) => createPage([], call))
    const { unmount } = renderList('page=9')
    await waitFor(() => expect(replace.mock.calls[0]?.[0]).toBe('/admin/users?page=2'))
    unmount()

    stubHub(() => createErrorResponse(500, 'INTERNAL_SERVER_ERROR', 'down'))
    renderList('')
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeTruthy()
})
