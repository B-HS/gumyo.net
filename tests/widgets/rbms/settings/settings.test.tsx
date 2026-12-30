import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC, ReactElement } from 'react'
import type { AccountConnection } from '@entities/rbms/account/account.schema'
import type { SessionUser } from '@entities/rbms/auth/auth.schema'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />
const refresh = mock()

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ refresh, replace: mock() }) }))

const { showSuccess, showError, showWarning } = setUpFakeToast()
const { AiProviderCard } = await import('@widgets/rbms/settings/ai-provider-card')
const { AiUsagePanel } = await import('@widgets/rbms/settings/ai-usage-panel')
const { GameAccountPanel } = await import('@widgets/rbms/settings/game-account-panel')
const { ProfilePanel } = await import('@widgets/rbms/settings/profile-panel')
const { RivalPanel } = await import('@widgets/rbms/settings/rival-panel')
const { SettingsTabs } = await import('@widgets/rbms/settings/settings-tabs')
const { parseSettingsTab } = await import('@widgets/rbms/settings/settings-tab.constant')

const { gameAccount, profilePanel, providerCard, recentSignIn, rivalPanel, usagePanel } = ko.settings
const HUB = { name: '홍길동', email: 'ho***@example.test', mark: '7d'.repeat(16) }
const ACCOUNT = { id: 'hong', name: '홍', linked_at: 1_780_000_000_000, has_password: true }
const USER: SessionUser = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' }
const RIVAL = { id: 'kim', name: '김', total_plays: 1, rank_points: 0, extra: {} }

let queryClient: QueryClient

const renderWithQuery = (element: ReactElement) => render(element, { wrapper: createQueryWrapper(queryClient) })

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    refresh.mockClear()
})

afterEach(() => {
    mock.restore()
})

const openAccount = async (
    connection: AccountConnection,
    respond: () => Response = () => new Response(null, { status: 204 }),
    session: { user: SessionUser } | null = { user: USER },
) => {
    const calls = stubHub(({ method, path }) => {
        if (method !== 'GET') return respond()
        return path === '/api/fe/account' ? createDataResponse(connection) : Response.json(session)
    })
    renderWithQuery(<GameAccountPanel userId={USER.id} />)
    await screen.findByText(connection.account === null ? gameAccount.emptyTitle : connection.account.id)
    return calls
}

describe('게임 계정', () => {
    test.each([
        [
            'hub 로 들어왔으면 바꾸고 끊을 수 있다',
            { hub: HUB, account: ACCOUNT },
            [gameAccount.passwordChange, gameAccount.unlink],
            gameAccount.footnote,
        ],
        [
            '비밀번호가 없으면 정하기만 한다',
            { hub: HUB, account: { ...ACCOUNT, has_password: false } },
            [gameAccount.passwordSet],
            gameAccount.footnoteWithoutPassword,
        ],
        ['비밀번호로 들어왔으면 바꾸지 못한다', { hub: null, account: ACCOUNT }, [], gameAccount.footnotePasswordSignIn],
        ['연결하지 않은 계정은 연결을 안내한다', { hub: null, account: { ...ACCOUNT, linked_at: null } }, [], gameAccount.footnoteUnlinked],
    ])('%s', async (_name, connection, buttons, footnote) => {
        await openAccount(connection)

        expect(screen.queryAllByRole('button').map(({ textContent }) => textContent)).toEqual(buttons)
        expect(screen.getByText(footnote)).toBeTruthy()
    })

    test('게임 계정이 없으면 연결하는 화면으로 보낸다', async () => {
        await openAccount({ hub: HUB, account: null })

        expect(screen.getByRole('link', { name: gameAccount.connect }).getAttribute('href')).toBe('/connect')
    })

    test('짧은 비밀번호는 보내지 않고, 저장할 때는 다른 로그인도 끊는 것이 기본이다', async () => {
        const calls = await openAccount({ hub: HUB, account: ACCOUNT })
        fireEvent.click(screen.getByRole('button', { name: gameAccount.passwordChange }))
        const input = await screen.findByLabelText(gameAccount.newPassword)
        fireEvent.change(input, { target: { value: 'short' } })
        fireEvent.submit(input)
        expect(screen.getByText(gameAccount.passwordTooShort.replace('{min}', '8'))).toBeTruthy()
        expect(calls.filter(({ method }) => method !== 'GET')).toHaveLength(0)

        fireEvent.change(input, { target: { value: '여덟글자비밀번호' } })
        fireEvent.submit(input)
        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(gameAccount.passwordChanged))
        expect(calls.find(({ method }) => method === 'PUT')).toMatchObject({
            path: '/api/fe/account/password',
            body: { password: '여덟글자비밀번호', revoke_others: true },
        })
    })

    test('로그인한 지 오래됐으면 다시 로그인하게 한다', async () => {
        await openAccount({ hub: HUB, account: ACCOUNT }, () => createErrorResponse(403, 'SESSION_NOT_FRESH', 'x'))
        fireEvent.click(screen.getByRole('button', { name: gameAccount.unlink }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: gameAccount.unlink }))

        expect(await screen.findByRole('heading', { name: recentSignIn.title })).toBeTruthy()
        expect(screen.getByRole('button', { name: recentSignIn.continueWith.replace('{provider}', 'GitHub') })).toBeTruthy()
        expect([showError.mock.calls.length, refresh.mock.calls.length]).toEqual([0, 0])
    })

    test.each([
        ['로그아웃했으면', null, ko.pages.auth.signedOutMeanwhile],
        ['다른 사람이면', { user: { ...USER, id: 'user-2' } }, ko.server.error.VIEWER_CHANGED],
    ])('그 사이 다른 창에서 %s 끊지 않고 알린다', async (_name, session, message) => {
        const calls = await openAccount({ hub: HUB, account: ACCOUNT }, undefined, session)
        fireEvent.click(screen.getByRole('button', { name: gameAccount.unlink }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: gameAccount.unlink }))

        await waitFor(() => expect(showError.mock.calls.map(([text]) => text)).toEqual([message]))
        expect(calls.filter(({ method }) => method !== 'GET')).toHaveLength(0)
    })

    test('hub 가 다른 사람이라고 답해도 알리고 화면을 다시 읽는다', async () => {
        await openAccount({ hub: HUB, account: ACCOUNT }, () => createErrorResponse(409, 'VIEWER_CHANGED', 'x'))
        fireEvent.click(screen.getByRole('button', { name: gameAccount.unlink }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: gameAccount.unlink }))

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(showError.mock.calls.map(([text]) => text)).toEqual([ko.server.error.VIEWER_CHANGED])
    })

    test('끊으면 그 계정의 자료를 지우고 화면을 다시 읽는다', async () => {
        const calls = await openAccount({ hub: HUB, account: ACCOUNT })
        queryClient.setQueryData(RBMS_QUERY_KEY.TOKEN.LIST, [])
        fireEvent.click(screen.getByRole('button', { name: gameAccount.unlink }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: gameAccount.unlink }))

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(queryClient.getQueryData(RBMS_QUERY_KEY.TOKEN.LIST)).toBeUndefined()
        expect(queryClient.getQueryData(RBMS_QUERY_KEY.ACCOUNT.ALL)).toBeDefined()
        expect(calls.find(({ method }) => method === 'DELETE')?.headers.get('x-hub-viewer')).toBe(HUB.mark)
    })
})

describe('탭', () => {
    test('모르는 탭은 첫 탭이다', () => {
        expect(['ai', 'dans', 'rivals', 'x', undefined].map(parseSettingsTab)).toEqual(['ai', 'dans', 'rivals', 'profile', 'profile'])
    })

    test('게임 계정이 없으면 그 자료를 읽지 않고 연결을 안내한다', async () => {
        const user = { ...USER, loginId: null }
        const calls = stubHub(() => Response.json({ user }))
        renderWithQuery(<SettingsTabs user={user} initialTab='tokens' />)

        expect(screen.getByRole('link', { name: gameAccount.connect })).toBeTruthy()
        await Bun.sleep(0)
        expect(calls).toHaveLength(0)
    })

    test('처음 연 탭이 가려져 있으면 탭 줄을 그 탭까지 옮긴다', () => {
        stubHub(() => Response.json({}, { status: 500 }))
        const scrollTo = spyOn(HTMLElement.prototype, 'scrollTo').mockImplementation(() => undefined)
        spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
            return this.getAttribute('role') === 'tab' ? new DOMRect(400, 0, 60, 36) : new DOMRect(0, 0, 390, 36)
        })
        renderWithQuery(<SettingsTabs user={USER} initialTab='ai' />)

        expect(scrollTo.mock.contexts[0]).toBe(screen.getByRole('tablist'))
        expect<unknown>(scrollTo.mock.calls[0]).toEqual([{ left: 235, behavior: 'instant' }])
    })
})

describe('라이벌', () => {
    test('목록을 읽지 못했으면 더하지 못한다', async () => {
        const calls = stubHub(() => Response.json({}, { status: 500 }))
        renderWithQuery(<RivalPanel playerId='hong' />)
        expect(await screen.findByText(rivalPanel.loadError)).toBeTruthy()
        fireEvent.change(screen.getByLabelText(rivalPanel.inputLabel), { target: { value: 'kim' } })
        fireEvent.click(screen.getByRole('button', { name: rivalPanel.add }))

        expect(calls.filter(({ method }) => method === 'PUT')).toHaveLength(0)
    })

    test('더할 때 이미 있는 라이벌도 함께 보낸다', async () => {
        const calls = stubHub(({ method }) => Response.json(method === 'PUT' ? [RIVAL, { ...RIVAL, id: 'lee' }] : [RIVAL]))
        renderWithQuery(<RivalPanel playerId='hong' />)
        await screen.findByText('kim')
        fireEvent.change(screen.getByLabelText(rivalPanel.inputLabel), { target: { value: ' lee ' } })
        fireEvent.click(screen.getByRole('button', { name: rivalPanel.add }))

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(rivalPanel.added))
        expect(calls.find(({ method }) => method === 'PUT')?.body).toEqual({ rivals: ['kim', 'lee'] })
    })

    test('아이디는 대소문자를 가리지 않고 견준다', async () => {
        const calls = stubHub(({ method }) => Response.json(method === 'PUT' ? [RIVAL, { ...RIVAL, id: 'lee' }] : [RIVAL]))
        renderWithQuery(<RivalPanel playerId='hong' />)
        await screen.findByText('kim')
        const input = screen.getByLabelText(rivalPanel.inputLabel)
        fireEvent.change(input, { target: { value: 'KIM' } })
        fireEvent.click(screen.getByRole('button', { name: rivalPanel.add }))
        expect(showWarning).toHaveBeenLastCalledWith(rivalPanel.duplicate)
        expect(calls.filter(({ method }) => method === 'PUT')).toHaveLength(0)

        fireEvent.change(input, { target: { value: 'LEE' } })
        fireEvent.click(screen.getByRole('button', { name: rivalPanel.add }))
        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(rivalPanel.added))
        expect(showWarning).toHaveBeenCalledTimes(1)
    })

    test('잇달아 두 번 눌러도 한 번만 보낸다', async () => {
        const calls = stubHub(({ method }) => Response.json(method === 'PUT' ? [RIVAL, { ...RIVAL, id: 'lee' }] : [RIVAL]))
        renderWithQuery(<RivalPanel playerId='hong' />)
        await screen.findByText('kim')
        fireEvent.change(screen.getByLabelText(rivalPanel.inputLabel), { target: { value: 'lee' } })
        const button = screen.getByRole('button', { name: rivalPanel.add })
        fireEvent.click(button)
        fireEvent.click(button)

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(rivalPanel.added))
        expect(calls.filter(({ method }) => method === 'PUT')).toHaveLength(1)
    })
})

test('키 검증을 잇달아 두 번 눌러도 한 번만 보낸다', async () => {
    const credential = { provider: 'openai', key_hint: '1234', model: 'gpt', created_at: 1, last_validated_at: 1, last_error_kind: null } as const
    const calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? credential : [credential]))
    renderWithQuery(<AiProviderCard provider='openai' credential={credential} isActive />)
    const button = screen.getByRole('button', { name: providerCard.revalidateLabel.replace('{provider}', 'OpenAI') })
    fireEvent.click(button)
    fireEvent.click(button)

    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(providerCard.valid.replace('{provider}', 'OpenAI')))
    expect(calls.filter(({ method }) => method === 'POST')).toHaveLength(1)
})

test.each([
    ['게임 계정이 있으면 순위에 나오는 그 이름', ACCOUNT, ACCOUNT.name],
    ['게임 계정이 없으면 로그인한 사람의 이름', null, USER.name],
])('표시 이름은 %s이다', async (_name, account, name) => {
    stubHub(() => createDataResponse({ hub: HUB, account }))
    queryClient.setQueryData(RBMS_QUERY_KEY.ACCOUNT.ALL, { hub: HUB, account })
    renderWithQuery(<ProfilePanel user={USER} />)

    expect(screen.getByText(profilePanel.displayName).closest('div')?.textContent).toBe(`${profilePanel.displayName}${name}`)
})

test('로그아웃을 잇달아 두 번 눌러도 한 번만 알린다', async () => {
    const calls = stubHub(({ method }) => Response.json(method === 'POST' ? { success: true } : { user: USER }))
    renderWithQuery(<ProfilePanel user={USER} />)
    const button = screen.getByRole('button', { name: profilePanel.signOut })
    fireEvent.click(button)
    fireEvent.click(button)

    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(profilePanel.signedOut))
    expect([calls.filter(({ method }) => method === 'POST').length, showSuccess.mock.calls.length]).toEqual([1, 1])
})

test('등록한 키를 읽지 못했으면 AI 설정의 폼을 그리지 않는다', async () => {
    const totals = { calls: 1, input_tokens: 1, output_tokens: 1, cached_input_tokens: 0 }
    const limits = { daily_calls: 30, concurrent_runs: 1, monthly_token_limit: null }
    stubHub(({ path }) => {
        if (path.endsWith('/usage')) return createDataResponse({ day: 'd', month: 'm', today: totals, this_month: totals, limits })
        if (path.endsWith('/settings')) return createDataResponse({ monthly_token_limit: null, default_provider: 'openai', updated_at: null })
        return Response.json({}, { status: 500 })
    })
    renderWithQuery(<AiUsagePanel />)

    expect(await screen.findByText(usagePanel.loadError)).toBeTruthy()
    expect(screen.getByText(usagePanel.todayCalls)).toBeTruthy()
    expect(screen.queryByText(common.save) === null).toBe(true)
})
