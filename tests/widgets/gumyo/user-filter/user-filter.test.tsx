import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const push = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { UserFilter } = await import('@widgets/gumyo/user-filter/user-filter.client')
const { useUserCondition } = await import('@widgets/gumyo/user-filter/use-user-condition')

const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const SEARCH_PATH = '/api/admin/users?'

const createUser = (id: string, email: string) => ({
    id,
    email,
    name: '홍길동',
    image: null,
    roles: ['user'],
    banned: false,
    banReason: null,
    banExpires: null,
    timezone: 'Asia/Seoul',
    storageQuotaBytes: 1024,
    storageUsedBytes: 0,
    lastSessionAt: null,
    createdAt: TIMESTAMP,
})

const createPage = (emails: readonly string[]) =>
    Response.json({
        success: true,
        data: emails.map((email) => createUser(`id-${email}`, email)),
        pagination: { page: 1, limit: 20, total: emails.length, totalPages: 1 },
    })

const readSearch = ({ path }: HubCall) => new URLSearchParams(path.slice(SEARCH_PATH.length)).get('q')

const createWrapper = () => createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))

const renderFilter = (canListUsers = true) =>
    render(<UserFilter pathname='/admin/logs' query={{ level: 'error', page: 3 }} condition={null} canListUsers={canListUsers} />, {
        wrapper: createWrapper(),
    })

const renderCondition = (options: Parameters<typeof useUserCondition>[0]) =>
    renderHook(() => useUserCondition(options), { wrapper: createWrapper() }).result

const type = (value: string) => fireEvent.change(screen.getByRole('combobox', { name: '사용자 찾기' }), { target: { value } })
const openFilter = () => fireEvent.click(screen.getByRole('combobox', { name: '사용자' }))

beforeEach(() => push.mockClear())
afterEach(() => mock.restore())

test('이어서 친 글자는 마지막 것만 찾고, 고르면 번호만 주소에 넣어 1쪽으로 간다', async () => {
    const calls = stubHub((call) => createPage(readSearch(call) === null ? ['a@example.com'] : ['kim@example.com']))
    renderFilter()
    expect(calls).toEqual([])

    openFilter()
    await screen.findByRole('option', { name: 'a@example.com' })
    type('홍')
    type('홍길')
    expect(screen.queryByRole('option')).toBeNull()

    fireEvent.click(await screen.findByRole('option', { name: 'kim@example.com' }))
    expect(calls.map(({ path }) => path)).toEqual([
        '/api/admin/users?sort=email&order=asc&limit=20',
        `/api/admin/users?q=${encodeURIComponent('홍길')}&sort=email&order=asc&limit=20`,
    ])
    expect(push.mock.calls[0]?.[0]).toBe('/admin/logs?level=error&userId=id-kim%40example.com')
})

test('찾지 못한 뒤 다시 열면 다시 찾는다', async () => {
    const responses = [createErrorResponse(500, 'INTERNAL_ERROR', '실패'), createPage(['a@example.com'])]
    stubHub(() => responses.shift() ?? createPage([]))
    renderFilter()

    openFilter()
    await screen.findByText('찾지 못했습니다. 닫았다가 다시 여세요.')
    fireEvent.keyDown(screen.getByRole('combobox', { name: '사용자 찾기' }), { key: 'Escape' })
    openFilter()
    expect(await screen.findByRole('option', { name: 'a@example.com' })).toBeDefined()
})

test('사용자 목록 권한이 없으면 그리지 않는다', () => {
    const calls = stubHub(() => createPage([]))
    renderFilter(false)

    expect(screen.queryByRole('combobox')).toBeNull()
    expect(calls).toEqual([])
})

test('조건 줄의 이메일은 목록이 비어도 사용자에게서 읽는다', async () => {
    const user = { ...createUser('user-1', 'kim@example.com'), emailVerified: true, updatedAt: TIMESTAMP }
    const usage = { storageUsedBytes: 0, mailAccounts: 0, events: 0, assets: 0, comments: 0 }
    const calls = stubHub(() => createDataResponse({ user, accounts: [], usage }))
    const result = renderCondition({ userId: 'user-1', canOpenUsers: true })

    await waitFor(() => expect(result.current).toEqual({ name: '사용자', value: 'kim@example.com', params: ['userId'] }))
    expect(calls.map(({ path }) => path)).toEqual(['/api/admin/users/user-1'])
})

test('없는 사용자는 없다고 보인다', async () => {
    stubHub(() => createErrorResponse(404, 'NOT_FOUND', '없음'))
    const result = renderCondition({ userId: 'user-1', canOpenUsers: true })

    await waitFor(() => expect(result.current?.value).toBe('없는 사용자'))
})

test.each([
    ['첫 행의 이메일', 'row@example.com', 'row@example.com'],
    ['정해진 이름', undefined, '고른 사용자'],
])('사용자를 읽을 권한이 없으면 부르지 않고 %s을 쓴다', (_, firstEmail, value) => {
    const calls = stubHub(() => createPage([]))

    expect(renderCondition({ userId: 'user-1', canOpenUsers: false, firstEmail }).current?.value).toBe(value)
    expect(renderCondition({ userId: undefined, canOpenUsers: true }).current).toBeNull()
    expect(calls).toEqual([])
})
