import { afterEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper, createTestQueryClient } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/api-tokens',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { showSuccess, showError } = setUpFakeToast()
const { OwnApiTokenList } = await import('@widgets/gumyo/own-api-token-list/own-api-token-list.client')

const TOKEN_PATH = '/api/auth/token'
const CHOICES_PATH = '/api/auth/token/permissions'
const PAST = '2020-01-01T00:00:00.000Z'
const SECRET = 'sample_not_a_real_value'
const TOKEN = {
    id: 1,
    name: '일정 동기화',
    last4: 'ab12',
    permissions: ['own:calendar:read', 'own:drive:read', 'own:mail:send'],
    expiresAt: PAST,
    lastUsedAt: null,
    createdAt: PAST,
}
const createChoice = (reach: string, resource: string, action: string, path: string) => ({
    name: `${reach}:${resource}:${action}`,
    reach,
    resource,
    action,
    endpoints: [{ method: 'GET', path }],
})
const CHOICES = {
    permissions: [
        createChoice('own', 'calendar', 'read', '/api/calendar/groups'),
        createChoice('own', 'calendar', 'write', '/api/calendar/events'),
        createChoice('own', 'mail', 'read', '/api/mail/accounts'),
        createChoice('own', 'mail', 'send', '/api/mail/messages/send'),
    ],
    perMinute: 60,
}
const ADMIN_CHOICE = createChoice('all', 'post', 'read', '/api/blog/admin/posts')

const respondByDefault = ({ method, path }: HubCall) => {
    if (method === 'DELETE') return createDataResponse({ deleted: true })
    if (method === 'POST')
        return createDataResponse({ id: 9, name: null, last4: 'alue', permissions: [], expiresAt: PAST, createdAt: PAST, token: SECRET })
    return createDataResponse(path === CHOICES_PATH ? CHOICES : [TOKEN])
}

const renderList = async (respond: (call: HubCall) => Response = respondByDefault) => {
    const calls = stubHub(respond)
    const queryClient = createTestQueryClient()
    render(
        <TooltipProvider>
            <OwnApiTokenList />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))
    return { calls, queryClient }
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const pick = (name: string) => act(async () => void fireEvent.click(screen.getByRole('checkbox', { name })))
const openForm = async (respond?: (call: HubCall) => Response) => {
    const result = await renderList(respond)
    await press('토큰 발급')
    return { ...result, dialog: within(screen.getByRole('dialog', { name: 'API 토큰 발급' })) }
}
const listPosts = (calls: readonly HubCall[]) => calls.filter(({ method }) => method === 'POST').map(({ path, body }) => ({ path, body }))

afterEach(() => mock.restore())

test('내 토큰과 한도를 보이고, 권한을 누르면 모두 보인다', async () => {
    await renderList()
    expect(screen.getByText('hub_…ab12')).toBeDefined()
    expect(screen.getByText('만료됨')).toBeDefined()
    expect(screen.getByText('요청 한도 1분에 60회 · 내 토큰을 모두 합쳐 셉니다')).toBeDefined()

    await press('일정 동기화 권한 3개 보기')
    const view = within(screen.getByRole('dialog', { name: '일정 동기화' }))
    expect(view.getByRole('region', { name: '내 자료 권한' }).textContent).toContain('메일보내기')
})

test('관리자에게는 한도가 없다고 보인다', async () => {
    await renderList((call) => (call.path === CHOICES_PATH ? createDataResponse({ ...CHOICES, perMinute: null }) : respondByDefault(call)))
    expect(screen.getByText('요청 한도 없음')).toBeDefined()
})

test('목록을 읽지 못하면 비었다고 하지 않는다', async () => {
    await renderList((call) => (call.path === TOKEN_PATH ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : respondByDefault(call)))
    expect(screen.getByText('목록을 불러오지 못했습니다')).toBeDefined()
    expect(screen.queryByText('API 토큰이 없습니다')).toBeNull()
})

test('고른 권한으로 발급하고, 토큰은 창에만 한 번 보인다', async () => {
    const { calls, queryClient, dialog } = await openForm()
    fireEvent.change(dialog.getByRole('textbox', { name: '이름' }), { target: { value: ' 백업 ' } })
    fireEvent.click(dialog.getByRole('radio', { name: '30일' }))
    await pick('메일 보내기')
    await pick('일정 읽기')
    expect(dialog.getByText('메일 보내기: 내 계정으로 메일이 실제로 나갑니다.')).toBeDefined()
    await press('부를 수 있는 주소 2개')
    expect(dialog.getByText('GET /api/calendar/groups')).toBeDefined()
    await press('발급')

    expect((await dialog.findByText(SECRET)).tagName).toBe('CODE')
    expect(dialog.getByText(/Authorization: Bearer 발급한_토큰.*\/api\/calendar\/groups/)).toBeDefined()
    expect(listPosts(calls)).toEqual([
        { path: TOKEN_PATH, body: { name: '백업', expiresInDays: 30, permissions: ['own:calendar:read', 'own:mail:send'] } },
    ])
    const cached = [...queryClient.getQueryCache().getAll(), ...queryClient.getMutationCache().getAll()].map(({ state }) => state)
    expect(JSON.stringify([cached, { ...localStorage }, { ...sessionStorage }, document.cookie, location.href])).not.toContain(SECRET)

    await act(async () => dialog.getAllByRole('button', { name: '닫기' }).forEach((button) => void fireEvent.click(button)))
    await act(async () => void fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '닫기' })))
    await waitFor(() => expect(document.body.textContent).not.toContain(SECRET))
})

test('권한을 고르지 않으면 보내지 않는다', async () => {
    const { calls, dialog } = await openForm()
    await press('발급')
    expect(await dialog.findByText('권한을 하나 이상 고르세요.')).toBeDefined()
    expect(listPosts(calls)).toEqual([])
})

test('읽기를 한 번에 고르고 빼며, 관리 권한은 받은 사람에게만 나온다', async () => {
    const { dialog } = await openForm((call) =>
        call.path === CHOICES_PATH ? createDataResponse({ ...CHOICES, permissions: [...CHOICES.permissions, ADMIN_CHOICE] }) : respondByDefault(call),
    )
    const listChecked = () => dialog.queryAllByRole('checkbox', { checked: true }).map((box) => box.getAttribute('aria-label'))
    await pick('일정 쓰기')
    await press('내 자료 읽기 모두 고르기')
    expect(listChecked()).toEqual(['일정 읽기', '일정 쓰기', '메일 읽기'])
    await press('내 자료 읽기 모두 고르기')
    expect(listChecked()).toEqual(['일정 쓰기'])
    expect(dialog.getByRole('checkbox', { name: '[관리] 글 읽기' })).toBeDefined()
})

test('표에 칸이 없는 동작도 한 줄로 나와 고를 수 있다', async () => {
    const choices = [createChoice('all', 'memo', 'write', '/api/memo/rag/model'), createChoice('all', 'memo', 'index', '/api/memo/rag/work')]
    const { calls, dialog } = await openForm((call) =>
        call.path === CHOICES_PATH ? createDataResponse({ ...CHOICES, permissions: [...CHOICES.permissions, ...choices] }) : respondByDefault(call),
    )
    const table = within(dialog.getByRole('table', { name: '관리 기능 권한' }))
    expect(table.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['메모', '메모 색인'])
    await pick('[관리] 메모 색인')
    expect(dialog.getByText('메모 색인: 뜻으로 찾기를 켠 모든 사람의 메모 글을 받습니다.')).toBeDefined()
    await press('발급')
    expect(await dialog.findByText(SECRET)).toBeDefined()
    expect(listPosts(calls)).toEqual([{ path: TOKEN_PATH, body: { expiresInDays: 90, permissions: ['all:memo:index'] } }])
})

test('일반 사용자에게는 관리 기능이 나오지 않는다', async () => {
    const { dialog } = await openForm()
    expect(dialog.getAllByRole('table')).toHaveLength(1)
})

test('역할이 바뀌어 거절되면 권한 아래에 이유를 보이고 입력을 남긴다', async () => {
    const { dialog } = await openForm((call) =>
        call.method === 'POST'
            ? Response.json(
                  {
                      success: false,
                      error: { code: 'VALIDATION_ERROR', message: 'no', fields: [{ path: 'permissions[0]', reason: 'invalid_value' }] },
                  },
                  { status: 400 },
              )
            : respondByDefault(call),
    )
    await pick('일정 읽기')
    await press('발급')
    expect(await dialog.findByText(/지금 역할로는 줄 수 없는 권한이 있습니다/)).toBeDefined()
    expect(dialog.getByRole('checkbox', { name: '일정 읽기' }).getAttribute('data-state')).toBe('checked')
    expect(showError).not.toHaveBeenCalled()
})

test('권한을 읽지 못하면 발급을 막고 다시 읽는다', async () => {
    let isBroken = true
    const { dialog } = await openForm((call) =>
        call.path === CHOICES_PATH && isBroken ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : respondByDefault(call),
    )
    expect(dialog.getByRole('button', { name: '발급' }).hasAttribute('disabled')).toBe(true)
    isBroken = false
    await press('다시 시도')
    expect(await dialog.findByRole('checkbox', { name: '일정 읽기' })).toBeDefined()
})

test('묻고 나서 그 토큰만 폐기한다', async () => {
    const { calls } = await renderList()
    await press('일정 동기화 폐기')
    expect(screen.getByRole('alertdialog').textContent).toContain('사용한 기록이 없습니다.')
    expect(calls.some(({ method }) => method === 'DELETE')).toBe(false)
    await press('폐기')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('토큰을 폐기했습니다.'))
    expect(calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)).toEqual(['/api/auth/token/1'])
})
