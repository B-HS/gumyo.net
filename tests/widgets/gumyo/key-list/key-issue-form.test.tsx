import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

const { showError } = setUpFakeToast()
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
const SECRET = 'sample_not_a_real_value'
const ADDRESS = `https://hub.example.com/api/spotify/playing/${SECRET}`
const ISSUED = { id: 9, name: null, expiresAt: null, createdAt: PAST }

const respondByDefault = ({ method, path }: HubCall) => {
    if (method !== 'POST') return createDataResponse(path === '/api/spotify/accounts' ? [ACCOUNT, { ...ACCOUNT, id: 6, displayName: '둘째' }] : [])
    if (path === '/api/weather/keys') return createDataResponse({ ...ISSUED, key: SECRET, dailyLimit: 1000 })
    if (path === '/api/spotify/keys') return createDataResponse({ ...ISSUED, key: SECRET })
    return createDataResponse({ ...ISSUED, token: SECRET, urls: { image: ADDRESS, widget: `${ADDRESS}/widget`, data: `${ADDRESS}/data` } })
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))

const openForm = async (search = '', respond: (call: HubCall) => Response = respondByDefault) => {
    const calls = stubHub(respond)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <KeyList query={parseListQuery(keyListQuerySchema, search)} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))
    await press('키 발급')
    return { calls, queryClient, dialog: within(screen.getByRole('dialog', { name: '키 발급' })) }
}

const readPost = (calls: readonly HubCall[]) => calls.filter(({ method }) => method === 'POST').map(({ path, body }) => ({ path, body }))

const expectNoTrace = (queryClient: QueryClient) => {
    const cached = [...queryClient.getQueryCache().getAll(), ...queryClient.getMutationCache().getAll()].map(({ state }) => state)
    expect(JSON.stringify([cached, { ...localStorage }, { ...sessionStorage }, document.cookie, location.href])).not.toContain(SECRET)
}

afterEach(() => mock.restore())

test('날씨 키를 발급하면 값과 예시를 보이고 다른 곳에 남기지 않는다', async () => {
    const { calls, queryClient, dialog } = await openForm()
    expect(dialog.queryByRole('radio', { name: 'API 토큰' })).toBeNull()
    fireEvent.change(dialog.getByRole('textbox', { name: '이름' }), { target: { value: ' 집 ' } })
    fireEvent.click(dialog.getByRole('radio', { name: '90일' }))
    await press('발급')

    expect((await dialog.findByText(SECRET)).tagName).toBe('CODE')
    expect(dialog.getByText('x-weather-key')).toBeDefined()
    expect(readPost(calls)).toEqual([{ path: '/api/weather/keys', body: { name: '집', expiresInDays: 90 } }])
    expectNoTrace(queryClient)

    await act(async () => dialog.getAllByRole('button', { name: '닫기' }).forEach((button) => void fireEvent.click(button)))
    await act(async () => void fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '닫기' })))
    await waitFor(() => expect(document.body.textContent).not.toContain(SECRET))
})

test('위젯은 계정을 골라야 하고 만료가 없으며 주소 셋을 보인다', async () => {
    const { calls, queryClient, dialog } = await openForm('kind=widget')
    expect(dialog.queryByRole('radio', { name: '90일' })).toBeNull()
    await press('발급')
    expect(dialog.getByText('계정을 고르세요.')).toBeDefined()
    expect(readPost(calls)).toEqual([])

    fireEvent.change(dialog.getByRole('combobox', { name: 'Spotify 계정' }), { target: { value: '6' } })
    await press('발급')
    await dialog.findByText(`${ADDRESS}/widget`)
    expect(dialog.getAllByRole('button', { name: /주소 복사$/ })).toHaveLength(3)
    expect(readPost(calls)).toEqual([{ path: '/api/spotify/widget-tokens', body: { spotifyAccountId: 6 } }])
    expectNoTrace(queryClient)
})

test('계정이 없으면 연결 화면으로 보내고 발급하지 못한다', async () => {
    const { dialog } = await openForm('kind=spotify', () => createDataResponse([]))
    expect(dialog.getByRole('link', { name: 'Spotify 연결' }).getAttribute('href')).toBe('/manage/connections/spotify')
    expect(dialog.getByRole<HTMLButtonElement>('button', { name: '발급' }).disabled).toBe(true)
})

test('hub 가 거절한 칸을 알리고 입력을 남긴다', async () => {
    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    const { dialog } = await openForm('', (call) =>
        call.method === 'POST'
            ? Response.json(
                  {
                      success: false,
                      error: { code: 'VALIDATION_ERROR', message: 'invalid', fields: [{ path: 'name', reason: 'too_long', limit: 100 }] },
                  },
                  { status: 400 },
              )
            : respondByDefault(call),
    )
    fireEvent.change(dialog.getByRole('textbox', { name: '이름' }), { target: { value: '집' } })
    await press('발급')
    expect(await dialog.findByText('100자까지 입력할 수 있습니다.')).toBeDefined()
    expect(dialog.getByRole<HTMLInputElement>('textbox', { name: '이름' }).value).toBe('집')
    expect(showError).not.toHaveBeenCalled()
    logError.mockRestore()
})

test('상한에 걸리면 이유를 알린다', async () => {
    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    await openForm('', (call) => (call.method === 'POST' ? createErrorResponse(400, 'CREDENTIAL_LIMIT_EXCEEDED', 'limit') : respondByDefault(call)))
    await press('발급')
    await waitFor(() => expect(showError).toHaveBeenCalledWith('종류마다 20개까지 발급할 수 있습니다. 쓰지 않는 것을 먼저 폐기하세요.'))
    logError.mockRestore()
})
