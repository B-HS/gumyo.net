import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { toUserRequestQuery, userDetailAddressSchema } from '@widgets/gumyo/user-detail/user-detail-query'

const router = { push: mock(), replace: mock(), refresh: mock() }
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))

const respondToAuth = mock<(path: string, body: unknown) => Promise<Response>>()
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient((path, body) => respondToAuth(path, body)) }))

const { UserDetailScreen } = await import('@widgets/gumyo/user-detail/user-detail.client')

notifyManager.setScheduler(queueMicrotask)
setUpFakeToast()

const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const USER = {
    id: 'user-2',
    email: 'member@example.com',
    name: '홍길동',
    image: null,
    roles: ['user'],
    banned: false,
    banReason: null as string | null,
    banExpires: null as string | null,
    timezone: 'Asia/Seoul',
    storageQuotaBytes: 1000,
    storageUsedBytes: 100,
    lastSessionAt: null,
    createdAt: TIMESTAMP,
    emailVerified: true,
    updatedAt: TIMESTAMP,
}
const SESSION = {
    id: 'session-1',
    userId: USER.id,
    userEmail: USER.email,
    ipAddress: null,
    userAgent: null,
    impersonatedBy: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    expiresAt: TIMESTAMP,
    isCurrent: false,
}
const FULL_ACCESS = {
    canListUsers: true,
    canSetRoles: true,
    canUpdateQuota: true,
    canBan: true,
    canListSessions: true,
    canRevokeSessions: true,
    canReadLogs: true,
    canReadMail: true,
    canReadCalendar: true,
    canReadDrive: true,
    canReadComments: true,
}

const createPage = (data: unknown[], pagination = {}) =>
    Response.json({ success: true, data, pagination: { page: 1, limit: 5, total: data.length, totalPages: 1, ...pagination } })

const renderScreen = ({ user = {}, isSelf = false, access = {}, search = '', isGone = false } = {}) => {
    const calls = stubHub(({ method, path }) => {
        if (method === 'DELETE') return createDataResponse({ id: SESSION.id, userId: USER.id })
        if (path.startsWith('/api/admin/users/'))
            return isGone
                ? createErrorResponse(404, 'USER_NOT_FOUND', 'Not found')
                : createDataResponse({
                      user: { ...USER, ...user },
                      accounts: [{ id: 'account-1', providerId: 'google', accountId: '1', createdAt: TIMESTAMP }],
                      usage: { storageUsedBytes: 100, mailAccounts: 3, events: 0, assets: 0, comments: 0 },
                  })
        if (path.startsWith('/api/admin/users'))
            return path.includes('page=2')
                ? createPage([{ ...USER }, { ...USER, id: 'user-3' }], { page: 2, limit: 1, total: 3, totalPages: 2 })
                : createPage([{ ...USER, id: 'user-1' }], { limit: 1, total: 3, totalPages: 2 })
        return path.startsWith('/api/admin/sessions') ? createPage([SESSION]) : createPage([])
    })
    const address = parseListQuery(userDetailAddressSchema, search)
    render(
        <TooltipProvider>
            <UserDetailScreen
                userId={USER.id}
                isSelf={isSelf}
                address={address}
                requestQuery={toUserRequestQuery(USER.id, address)}
                access={{ ...FULL_ACCESS, ...access }}
            />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

beforeEach(() => {
    mock.restore()
    respondToAuth.mockReset()
    respondToAuth.mockImplementation(async () => Response.json({ success: true }))
})
afterEach(cleanup)

test('2쪽의 첫 사용자에서 이전은 1쪽의 마지막 사용자이고 그 목록을 1쪽으로 바꾼다', async () => {
    renderScreen({ search: 'list=q%3Dkim%26page%3D2' })

    const previous = await screen.findByRole('link', { name: '이전 항목' })
    expect(previous.getAttribute('href')).toBe('/admin/users/user-1?list=q%3Dkim')
    expect(screen.getByRole('link', { name: '사용자 목록' }).getAttribute('href')).toBe('/admin/users?q=kim&page=2')
    expect(screen.getByRole('link', { name: '요청' }).getAttribute('href')).toBe('/admin/users/user-2?list=q%3Dkim%26page%3D2&tab=requests')
})

test('사유 없이 차단한 사용자에 영어가 보이지 않고 해제할 수 있다', async () => {
    renderScreen({ user: { banned: true, banReason: 'No reason' } })

    expect(await screen.findByText(/사유 없음/)).toBeTruthy()
    expect(screen.queryByText(/No reason/)).toBeNull()
    expect(screen.queryByRole('button', { name: '차단' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '차단 해제' }))
    await waitFor(() => expect(respondToAuth.mock.calls[0]).toEqual(['/api/auth/admin/unban-user', { userId: USER.id }]))
})

test('기간이 지난 차단은 차단으로 보이지 않는다', async () => {
    renderScreen({ user: { banned: true, banExpires: '2020-01-01T00:00:00.000Z' } })

    expect(await screen.findByText('정상')).toBeTruthy()
    expect(screen.queryByRole('button', { name: '차단 해제' })).toBeNull()
})

test('자기 자신은 차단할 수 없고 이유가 보인다', async () => {
    renderScreen({ isSelf: true })

    expect(await screen.findByRole('button', { name: '차단' })).toHaveProperty('disabled', true)
    expect(screen.getByText('자기 자신은 차단할 수 없습니다.')).toBeTruthy()
})

test('세션은 물은 뒤에만 끊는다', async () => {
    const calls = renderScreen()
    const listDeleted = () => calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)

    fireEvent.click(await screen.findByRole('button', { name: '알 수 없는 기기 끊기' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/member@example.com/)).toBeTruthy()
    expect(listDeleted()).toEqual([])

    fireEvent.click(within(dialog).getByRole('button', { name: '끊기' }))
    await waitFor(() => expect(listDeleted()).toEqual(['/api/admin/sessions/session-1']))
})

test('권한이 없으면 바꾸는 버튼과 요청 탭과 이전, 다음이 없다', async () => {
    const calls = renderScreen({
        search: 'tab=requests&list=page%3D2',
        access: Object.fromEntries(Object.keys(FULL_ACCESS).map((name) => [name, false])),
    })

    expect(await screen.findByRole('heading', { level: 1, name: '홍길동' })).toBeTruthy()
    for (const name of ['저장', '차단', '모두 끊기']) expect(screen.queryByRole('button', { name })).toBeNull()
    expect(screen.queryByRole('link', { name: '요청' })).toBeNull()
    expect(screen.queryByRole('navigation', { name: '이전과 다음 항목' })).toBeNull()
    expect(screen.queryByRole('link', { name: '메일 계정 3개 보기' })).toBeNull()
    expect(calls.map(({ path }) => path)).toEqual(['/api/admin/users/user-2'])
})

test('요청 탭은 기간이 없으면 최근 7일을 읽고, 빈 결과를 알린다', async () => {
    const calls = renderScreen({ search: 'tab=requests' })

    expect(await screen.findByText('이 기간의 요청이 없습니다')).toBeTruthy()
    expect(screen.getByText('최근 7일')).toBeTruthy()
    const requested = calls.find(({ path }) => path.startsWith('/api/admin/requests'))?.path ?? ''
    expect(requested).toContain('userId=user-2')
    expect(requested).toContain('from=')

    const read = (search: string) => toUserRequestQuery(USER.id, parseListQuery(userDetailAddressSchema, search))
    expect(read('to=2026-02-01&page=2')).toEqual({ userId: USER.id, from: undefined, to: '2026-02-01', page: 2 })
})

test('없는 사용자는 안내와 온 목록의 링크를 보인다', async () => {
    renderScreen({ isGone: true, search: 'list=q%3Dkim' })

    expect(await screen.findByRole('heading', { level: 1, name: '사용자를 찾을 수 없습니다' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '목록으로' }).getAttribute('href')).toBe('/admin/users?q=kim')
})
