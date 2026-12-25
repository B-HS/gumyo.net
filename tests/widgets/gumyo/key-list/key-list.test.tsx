import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/keys',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { showSuccess } = setUpFakeToast()
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { keyListQuerySchema } = await import('@widgets/gumyo/key-list/key-row')
const { KeyList } = await import('@widgets/gumyo/key-list/key-list.client')

const PAST = '2020-01-01T00:00:00.000Z'
const ACCOUNT = {
    id: 5,
    spotifyUserId: 'demo',
    displayName: '시험 계정',
    email: null,
    isActive: true,
    isLinked: true,
    keyCount: 1,
    widgetTokenCount: 1,
    createdAt: PAST,
    updatedAt: PAST,
}
const RESPONSES = {
    '/api/auth/token': [{ id: 1, name: '옛 토큰', expiresAt: PAST, lastUsedAt: null, createdAt: PAST }],
    '/api/weather/keys': [{ id: 1, name: '집', dailyLimit: 1000, todayUsage: 12, expiresAt: null, lastUsedAt: PAST, createdAt: PAST }],
    '/api/spotify/keys': [{ id: 1, spotifyAccountId: 5, name: '음악', expiresAt: null, lastUsedAt: null, createdAt: PAST }],
    '/api/spotify/widget-tokens': [{ id: 1, spotifyAccountId: 5, name: '블로그', isActive: true, createdAt: PAST }],
    '/api/spotify/accounts': [ACCOUNT],
}

const respondByDefault = ({ method, path, body }: HubCall) => {
    if (method === 'DELETE') return createDataResponse({ deleted: true })
    if (method === 'PATCH') return createDataResponse({ id: 1, ...Object(body) })
    return createDataResponse(new Map(Object.entries(RESPONSES)).get(path))
}

const renderList = (search = '', respond: (call: HubCall) => Response = respondByDefault) => {
    const calls = stubHub(respond)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <KeyList query={parseListQuery(keyListQuerySchema, search)} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return calls
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))

afterEach(() => mock.restore())

test('네 종류를 한 표에 보이고 주소의 종류로 거른다', async () => {
    renderList()
    await screen.findByText('집')
    expect(screen.getAllByRole('row')).toHaveLength(5)
    expect(screen.getAllByText('시험 계정')).toHaveLength(2)
    expect(screen.getByText('지남')).toBeDefined()
    expect(screen.getAllByRole('switch')).toHaveLength(1)
})

test('종류로 거르면 그 종류만 보인다', async () => {
    renderList('kind=widget')
    await screen.findByText('블로그')
    expect(screen.getAllByRole('row')).toHaveLength(2)
})

test('한 종류가 실패하면 나머지를 보이고 실패한 종류를 다시 읽는다', async () => {
    let isBroken = true
    const calls = renderList('', (call) =>
        call.path === '/api/spotify/keys' && isBroken ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : respondByDefault(call),
    )
    expect(await screen.findByText('불러오지 못한 종류: Spotify 키')).toBeDefined()
    expect(screen.getByText('집')).toBeDefined()

    isBroken = false
    const before = calls.length
    await press('다시 시도')
    await screen.findByText('음악')
    expect(calls.slice(before).map(({ path }) => path)).toEqual(['/api/spotify/keys'])
    expect(screen.queryByText('불러오지 못한 종류: Spotify 키')).toBeNull()
})

test('나머지가 비어 있고 한 종류가 실패하면 비었다고 하지 않는다', async () => {
    renderList('', ({ path }) => (path === '/api/weather/keys' ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : createDataResponse([])))
    expect(await screen.findByText('목록을 불러오지 못했습니다')).toBeDefined()
    expect(screen.queryByText('키가 없습니다')).toBeNull()
})

const REVOKE_CASES = [
    ['옛 토큰', '/api/auth/token/1', '사용한 기록이 없습니다.'],
    ['집', '/api/weather/keys/1', '최근 24시간에 12번 호출했습니다.'],
    ['음악', '/api/spotify/keys/1', '사용한 기록이 없습니다.'],
    ['블로그', '/api/spotify/widget-tokens/1', '위젯을 넣은 곳에 그림이 나오지 않고'],
] as const

test.each(REVOKE_CASES)('%s 의 폐기는 그 종류의 주소로만 보낸다', async (name, path, text) => {
    const calls = renderList()
    await screen.findByText(name)
    await press(`${name} 폐기`)
    expect(screen.getByRole('alertdialog').textContent).toContain(text)
    await press('취소')
    expect(calls.some(({ method }) => method === 'DELETE')).toBe(false)

    await press(`${name} 폐기`)
    await press('폐기')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
    expect(calls.filter(({ method }) => method === 'DELETE').map((call) => call.path)).toEqual([path])
})

test('위젯은 묻지 않고 끄고 되돌리기를 준다', async () => {
    const calls = renderList()
    await screen.findByText('블로그')
    await act(async () => void fireEvent.click(screen.getByRole('switch', { name: '블로그 사용' })))
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
    await act(async () => showSuccess.mock.calls[0]?.[1].action.onClick())
    const sent = calls.filter(({ method }) => method === 'PATCH')
    expect(sent.map(({ path, body }) => [path, body])).toEqual([
        ['/api/spotify/widget-tokens/1/active', { isActive: false }],
        ['/api/spotify/widget-tokens/1/active', { isActive: true }],
    ])
})
