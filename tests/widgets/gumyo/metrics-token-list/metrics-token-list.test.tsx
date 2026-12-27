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
    usePathname: () => '/admin/metrics/tokens',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { showError, showSuccess } = setUpFakeToast()
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { metricsTokenListSchema } = await import('@widgets/gumyo/metrics-token-list/metrics-token-list-query')
const { MetricsTokenList } = await import('@widgets/gumyo/metrics-token-list/metrics-token-list.client')

const SECRET = 'sample_not_a_real_value'
const PAST = '2020-01-01T00:00:00.000Z'
const createToken = (id: number, alias: string, changes: object = {}) => ({
    id,
    alias,
    scope: 'client',
    dailyLimit: 20_000,
    expiresAt: null,
    lastUsedAt: null,
    revokedAt: null,
    createdAt: PAST,
    ...changes,
})
const TOKENS = [createToken(1, '노트북'), createToken(2, '지난 토큰', { expiresAt: PAST }), createToken(3, '버린 토큰', { revokedAt: PAST })]
const createDevice = (deviceId: string, tokenId: number) => ({
    deviceId,
    tokenId,
    tokenAlias: 'demo',
    hostname: null,
    os: null,
    arch: null,
    agentVersion: null,
    firstSeenAt: PAST,
    lastSeenAt: PAST,
    online: false,
})
const DEVICES = [createDevice('a', 1), createDevice('b', 1), createDevice('c', 2)]

const respondByDefault = ({ method, path }: HubCall) => {
    if (method === 'POST') return createDataResponse({ id: 9, token: SECRET })
    if (method === 'DELETE') return createDataResponse({ revoked: true })
    return createDataResponse(path.endsWith('/devices') ? DEVICES : TOKENS)
}

const renderList = ({
    search = '',
    isReadOnly = false,
    respond = respondByDefault,
}: { search?: string; isReadOnly?: boolean; respond?: typeof respondByDefault } = {}) => {
    const calls = stubHub(respond)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <MetricsTokenList query={parseListQuery(metricsTokenListSchema, search)} canWrite={!isReadOnly} canDelete={!isReadOnly} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return { calls, queryClient }
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const readAliases = () => TOKENS.map(({ alias }) => alias).filter((alias) => screen.queryByText(alias) !== null)

afterEach(() => mock.restore())

test('처음에는 유효한 토큰만 보이고 주소의 상태로 거른다', async () => {
    renderList()
    await screen.findByText('노트북')
    expect(readAliases()).toEqual(['노트북'])
    expect(screen.getByRole('link', { name: '폐기' }).getAttribute('href')).toBe('/admin/metrics/tokens?state=revoked')
})

test('전체에서는 폐기한 토큰에 폐기 버튼이 없다', async () => {
    renderList({ search: 'state=all' })
    await screen.findByText('노트북')
    expect(readAliases()).toHaveLength(3)
    expect(screen.queryByRole('button', { name: '지난 토큰 폐기' })).not.toBeNull()
    expect(screen.queryByRole('button', { name: '버린 토큰 폐기' })).toBeNull()
})

test('쓰기와 삭제 권한이 없으면 버튼이 없고 기기를 읽지 않는다', async () => {
    const { calls } = renderList({ isReadOnly: true })
    await screen.findByText('노트북')
    expect(screen.queryByRole('button', { name: '토큰 발급' })).toBeNull()
    expect(screen.queryByRole('button', { name: '노트북 폐기' })).toBeNull()
    expect(calls.map(({ path }) => path)).toEqual(['/api/metrics/tokens'])
})

test('설정되지 않았으면 안내만 보인다', async () => {
    renderList({ respond: () => createErrorResponse(503, 'SERVICE_NOT_CONFIGURED', 'missing') })
    expect(await screen.findByText('수집 기능이 설정되지 않았습니다.')).toBeDefined()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button', { name: '토큰 발급' })).toBeNull()
})

test('폐기 확인에 기기 수를 적고, 취소하면 보내지 않는다', async () => {
    const { calls } = renderList()
    await screen.findByText('노트북')
    await waitFor(() => expect(calls).toHaveLength(2))
    await press('노트북 폐기')
    const dialog = screen.getByRole('alertdialog', { name: "'노트북' 토큰을 폐기할까요?" })
    expect(dialog.textContent).toContain('기기 2대가 이 토큰으로 보내고 있습니다.')
    await press('취소')
    expect(calls.some(({ method }) => method === 'DELETE')).toBe(false)

    await press('노트북 폐기')
    await press('폐기')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('토큰을 폐기했습니다.'))
    expect(calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)).toEqual(['/api/metrics/tokens/1'])
})

test('기기 조회가 실패하면 수 없이 묻는다', async () => {
    const { calls } = renderList({
        respond: (call) => (call.path.endsWith('/devices') ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : respondByDefault(call)),
    })
    await screen.findByText('노트북')
    await waitFor(() => expect(calls).toHaveLength(2))
    await press('노트북 폐기')
    const text = screen.getByRole('alertdialog').textContent
    expect(text).toContain('되돌릴 수 없습니다.')
    expect(text).not.toContain('기기')
})

test('발급한 값은 화면에만 있고 캐시, 저장소, 주소에 남지 않는다', async () => {
    const { calls, queryClient } = renderList()
    await screen.findByText('노트북')
    await press('토큰 발급')
    const dialog = within(screen.getByRole('dialog', { name: '수집 토큰 발급' }))

    await press('발급')
    expect(dialog.getByText('별칭을 입력하세요.')).toBeDefined()
    expect(calls.some(({ method }) => method === 'POST')).toBe(false)

    fireEvent.change(dialog.getByRole('textbox', { name: '별칭' }), { target: { value: ' 서버 ' } })
    fireEvent.change(dialog.getByRole('textbox', { name: '하루 한도' }), { target: { value: '500' } })
    fireEvent.click(dialog.getByRole('radio', { name: '관리' }))
    fireEvent.click(dialog.getByRole('radio', { name: '90일' }))
    expect(dialog.getByText('기록을 읽고 토큰을 발급하고 폐기할 수 있습니다.')).toBeDefined()
    await press('발급')

    expect((await dialog.findByText(SECRET)).tagName).toBe('CODE')
    expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({ alias: '서버', scope: 'admin', expiresInDays: 90, dailyLimit: 500 })
    const cached = [...queryClient.getQueryCache().getAll(), ...queryClient.getMutationCache().getAll()].map(({ state }) => state)
    expect(JSON.stringify([cached, { ...localStorage }, { ...sessionStorage }, document.cookie, location.href])).not.toContain(SECRET)
})

test('발급이 실패하면 입력이 남는다', async () => {
    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    renderList({ respond: (call) => (call.method === 'POST' ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : respondByDefault(call)) })
    await screen.findByText('노트북')
    await press('토큰 발급')
    fireEvent.change(screen.getByRole('textbox', { name: '별칭' }), { target: { value: '서버' } })
    await press('발급')

    await waitFor(() => expect(showError).toHaveBeenCalledWith('토큰을 발급하지 못했습니다.'))
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '별칭' }).value).toBe('서버')
    logError.mockRestore()
})
