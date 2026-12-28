import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ usePathname: () => '/admin/api-tokens/limits', useRouter: () => ({ push: mock(), replace: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json({})) }))

const { ApiLimitList } = await import('@widgets/gumyo/api-limit-list/api-limit-list.client')

const { showSuccess, showError } = setUpFakeToast()

const LIMIT_PATH = '/api/admin/api-limits'
const MEMBER = { userId: 'user/1', userEmail: 'member@example.com', perMinute: 300, isUnlimited: false, updatedAt: '2026-01-01T00:00:00.000Z' }
const ADMIN = { ...MEMBER, userId: 'admin-1', userEmail: 'admin@example.com', perMinute: 5, isUnlimited: true }
const OVERVIEW = { defaultPerMinute: 60, maxPerMinute: 10_000, users: [MEMBER, ADMIN] }

const respondByDefault = () => createDataResponse(OVERVIEW)

const renderList = async (respond: (call: HubCall) => Response = respondByDefault, canWrite = true) => {
    const calls = stubHub(respond)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <ApiLimitList canWrite={canWrite} canListUsers canOpenUsers />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))
    return calls
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const openMenu = async (name: string, item: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: item }))
}
const typeLimit = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: '1분에 받을 요청' }), { target: { value } })
const listChanges = (calls: readonly HubCall[]) =>
    calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])

afterEach(() => mock.restore())

test('기본 한도와 따로 정한 사용자를 보이고, 관리자의 한도는 적용되지 않는다고 알린다', async () => {
    await renderList()
    expect(screen.getByText('1분에 60회')).toBeDefined()
    expect(screen.getByText('300회')).toBeDefined()
    expect(screen.getAllByText('관리자라 제한 없음')).toHaveLength(1)
})

test('기본 한도를 바꾼다', async () => {
    const calls = await renderList()
    await press('기본 한도 바꾸기')
    typeLimit('1,200')
    await press('저장')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('요청 한도를 바꿨습니다.'))
    expect(listChanges(calls)).toEqual([['PUT', `${LIMIT_PATH}/default`, { perMinute: 1200 }]])
})

test.each(['', '0', '-1', '1.5', '10001', '많이'])('한도로 쓸 수 없는 값은 보내지 않는다: %p', async (value) => {
    const calls = await renderList()
    await press('기본 한도 바꾸기')
    typeLimit(value)
    await press('저장')
    expect(await screen.findByText('1~10,000 사이의 정수를 입력하세요.')).toBeDefined()
    expect(listChanges(calls)).toEqual([])
})

test('한 사용자의 한도를 바꾸고 기본으로 되돌린다', async () => {
    const calls = await renderList()
    await openMenu('member@example.com 메뉴', '한도 바꾸기')
    expect(screen.getByRole('textbox', { name: '1분에 받을 요청' }).getAttribute('value')).toBe('300')
    typeLimit('30')
    await press('저장')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))

    await openMenu('member@example.com 메뉴', '기본 한도로')
    expect(screen.getByRole('alertdialog').textContent).toContain('1분에 300회에서 60회로')
    await press('되돌리기')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('기본 한도로 되돌렸습니다.'))
    expect(listChanges(calls)).toEqual([
        ['PUT', `${LIMIT_PATH}/users/user%2F1`, { perMinute: 30 }],
        ['DELETE', `${LIMIT_PATH}/users/user%2F1`, undefined],
    ])
})

const USER = {
    id: 'user-2',
    email: 'other@example.com',
    name: '다른 사람',
    image: null,
    roles: ['user'],
    banned: false,
    banReason: null,
    banExpires: null,
    timezone: 'Asia/Seoul',
    storageQuotaBytes: 1000,
    storageUsedBytes: 0,
    lastSessionAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
}

test('사용자를 찾아 한도를 정하고, 고르지 않으면 보내지 않는다', async () => {
    const calls = await renderList(({ path }) =>
        path.startsWith('/api/admin/users')
            ? Response.json({ success: true, data: [USER], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })
            : respondByDefault(),
    )
    await press('사용자 추가')
    await press('저장')
    const dialog = within(screen.getByRole('dialog', { name: '사용자 한도 정하기' }))
    expect(await dialog.findByText('사용자를 고르세요.')).toBeDefined()
    expect(listChanges(calls)).toEqual([])

    await act(async () => void fireEvent.click(dialog.getByRole('combobox', { name: /사용자/ })))
    fireEvent.click(await screen.findByRole('option', { name: /other@example.com/ }))
    typeLimit('120')
    await press('저장')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
    expect(listChanges(calls)).toEqual([['PUT', `${LIMIT_PATH}/users/user-2`, { perMinute: 120 }]])
})

test('거절되면 알리고 입력을 남긴다', async () => {
    await renderList(({ method }) => (method === 'PUT' ? createErrorResponse(403, 'FORBIDDEN', 'no') : respondByDefault()))
    await press('기본 한도 바꾸기')
    typeLimit('90')
    await press('저장')
    await waitFor(() => expect(showError).toHaveBeenCalledWith('권한이 없습니다.'))
    expect(screen.getByRole('textbox', { name: '1분에 받을 요청' }).getAttribute('value')).toBe('90')
})

test('바꿀 권한이 없으면 보기만 한다', async () => {
    await renderList(respondByDefault, false)
    expect(screen.queryByRole('button', { name: '기본 한도 바꾸기' })).toBeNull()
    expect(screen.queryByRole('button', { name: '사용자 추가' })).toBeNull()
})

test('읽지 못하면 한도와 목록 모두 그렇다고 알린다', async () => {
    await renderList(() => createErrorResponse(500, 'INTERNAL_ERROR', 'failed'))
    expect(screen.getAllByText('불러오지 못함').length).toBeGreaterThan(0)
    expect(screen.queryByText('한도를 따로 정한 사용자가 없습니다')).toBeNull()
})
