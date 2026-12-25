import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/connections/ai',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { AiConnectionPanel } = await import('@widgets/gumyo/ai-connection/ai-connection-panel.client')

const TIME = '2026-12-25T01:00:00.000Z'
const SECRET = 'sample_not_a_real_value'
const ANTHROPIC = {
    id: 1,
    provider: 'anthropic',
    authType: 'apikey',
    status: 'active',
    statusDetail: null,
    displayName: '개인',
    lastUsedAt: null,
    lastRefreshedAt: null,
    modelsFetchedAt: TIME,
    createdAt: TIME,
    updatedAt: TIME,
}
const EXPIRED_CODEX = {
    ...ANTHROPIC,
    id: 2,
    provider: 'codex',
    authType: 'oauth',
    status: 'reauth_required',
    statusDetail: 'refresh token expired',
    displayName: 'codex',
}
const COUNTS = Object.fromEntries(
    ['apiTokens', 'weatherKeys', 'spotifyKeys', 'widgetTokens', 'spotifyAccounts', 'events', 'calendarGroups', 'folders', 'assets', 'resumes'].map(
        (name) => [name, 0],
    ),
)
const createOverview = (isConfigured: boolean) => ({
    services: { ai: { isConfigured }, spotify: { isConfigured }, googleMail: { isConfigured } },
    ai: [],
    mail: [],
    drive: { used: 0, total: 0 },
    counts: COUNTS,
    expiring: [],
})

const respond = ({ method, path }: HubCall) => {
    if (method === 'DELETE') return createDataResponse({ deleted: true })
    if (method !== 'GET') return createDataResponse(path.endsWith('/refresh') ? [] : ANTHROPIC)
    if (path === '/api/me/overview') return createDataResponse(createOverview(true))
    return createDataResponse(path.endsWith('/models') ? [{ modelId: 'a', displayName: 'A' }] : [ANTHROPIC, EXPIRED_CODEX])
}

const openPanel = async (answer: (call: HubCall) => Response | Promise<Response> = respond) => {
    const calls = stubHub(answer)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <AiConnectionPanel />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    await screen.findByText('개인')
    return { calls, queryClient }
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const openMenu = async (provider: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: `${provider} 메뉴` }), { key: 'Enter' })
    return within(await screen.findByRole('menu'))
}
const getChanges = (calls: HubCall[]) => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])

afterEach(() => mock.restore())

test('제공자 셋을 늘 보이고 켜진 연결의 모델만 읽는다', async () => {
    const { calls } = await openPanel()

    const table = within(screen.getByRole('table', { name: 'AI 연결 목록' }))
    expect(['Codex', 'Anthropic', 'Ollama'].every((label) => table.queryByText(label) !== null)).toBe(true)
    expect(table.getByText('연결 안 됨')).toBeDefined()
    expect(await table.findByText('1개')).toBeDefined()
    expect(screen.getByText('refresh token expired')).toBeDefined()
    expect(calls.map(({ path }) => path).filter((path) => path.endsWith('/models'))).toEqual(['/api/ai/anthropic/models'])
})

test('거절되면 이유를 보이고 입력을 유지한다. 성공하면 현황도 다시 읽고 값을 남기지 않는다', async () => {
    const refusals = [createErrorResponse(401, 'AI_CREDENTIALS_INVALID', '자격증명이 유효하지 않습니다')]
    const { calls, queryClient } = await openPanel((call) => (call.method === 'POST' ? (refusals.shift() ?? respond(call)) : respond(call)))

    await press('Ollama 연결')
    await press('연결')
    expect(screen.getByText('API 키 값을 입력하세요.')).toBeDefined()
    expect(getChanges(calls)).toEqual([])

    type('API 키', SECRET)
    expect(screen.getByLabelText('API 키').getAttribute('type')).toBe('password')
    await press('연결')
    expect(await screen.findByText('자격증명이 유효하지 않습니다')).toBeDefined()
    expect(screen.getByLabelText<HTMLInputElement>('API 키').value).toBe(SECRET)

    const countOverviews = () => calls.filter(({ path }) => path === '/api/me/overview').length
    const overviewCount = countOverviews()
    await press('연결')
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(getChanges(calls).at(-1)).toEqual(['POST', '/api/ai/providers', { provider: 'ollama', credentials: { apiKey: SECRET } }])
    expect(countOverviews()).toBeGreaterThan(overviewCount)
    const cached = [...queryClient.getQueryCache().getAll(), ...queryClient.getMutationCache().getAll()].map(({ state }) => state)
    expect(JSON.stringify(cached)).not.toContain(SECRET)
})

test('확인하는 동안 창이 닫히지 않는다', async () => {
    const answer = Promise.withResolvers<Response>()
    await openPanel((call) => (call.method === 'POST' ? answer.promise : respond(call)))
    await press('Ollama 연결')
    type('API 키', SECRET)
    await press('연결')

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog') !== null).toBe(true)
    await act(async () => answer.resolve(createDataResponse(ANTHROPIC)))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
})

test('codex 는 세 토큰 가운데 빠진 칸을 보내기 전에 알린다', async () => {
    const { calls } = await openPanel()
    await press('다시 연결')

    expect(screen.getByRole('dialog', { name: 'Codex 다시 연결' }).textContent).toContain('자격증명이 새로 넣은 값으로 바뀝니다')
    type('Access Token', 'a')
    await press('연결')
    expect(screen.getByText('ID Token 값을 입력하세요.')).toBeDefined()
    expect(screen.getByText('Refresh Token 값을 입력하세요.')).toBeDefined()
    expect(document.activeElement).toBe(screen.getByLabelText('ID Token'))
    expect(getChanges(calls)).toEqual([])

    fireEvent.click(screen.getByText('토큰 하나', { selector: '[role=dialog] *' }))
    await press('연결')
    await waitFor(() => expect(getChanges(calls)).toEqual([['POST', '/api/ai/providers', { provider: 'codex', credentials: { accessToken: 'a' } }]]))
})

test('다시 로그인해야 하는 연결은 재개할 수 없고, 켜진 연결은 바로 중지한다', async () => {
    const { calls } = await openPanel()

    const codexMenu = await openMenu('Codex')
    expect(codexMenu.getAllByRole('menuitem').map(({ textContent }) => textContent)).toEqual(['이름 바꾸기', '다시 연결', '삭제'])
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu') === null).toBe(true))

    fireEvent.click((await openMenu('Anthropic')).getByRole('menuitem', { name: '사용 중지' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('사용을 중지했습니다.'))
    expect(getChanges(calls)).toEqual([['PATCH', '/api/ai/providers/1', { status: 'disabled' }]])
})

test('삭제는 대화가 남는다고 알리고 확인한 뒤에만 지운다', async () => {
    const { calls } = await openPanel()

    fireEvent.click((await openMenu('Anthropic')).getByRole('menuitem', { name: '삭제' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('대화는 남지만 이어서 쓸 수 없습니다.')
    await press('취소')
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Anthropic 메뉴'))
    expect(getChanges(calls)).toEqual([])

    fireEvent.click((await openMenu('Anthropic')).getByRole('menuitem', { name: '삭제' }))
    await press('삭제')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(getChanges(calls)).toEqual([['DELETE', '/api/ai/providers/1', undefined]])
})

test('AI 가 설정되지 않았으면 안내하고 연결을 막는다', async () => {
    await openPanel((call) => (call.path === '/api/me/overview' ? createDataResponse(createOverview(false)) : respond(call)))

    expect(await screen.findByText('AI 기능이 아직 설정되지 않았습니다')).toBeDefined()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Ollama 연결' }).disabled).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '다시 연결' }).disabled).toBe(true)
})
