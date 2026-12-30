import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC, ReactElement } from 'react'
import type { AiCredential } from '@entities/rbms/ai/ai.schema'
import type { SessionUser } from '@entities/rbms/auth/auth.schema'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ refresh: mock(), replace: mock() }) }))
setUpFakeToast()

const { AiCredentialPanel } = await import('@widgets/rbms/settings/ai-credential-panel')
const { GameAccountPanel } = await import('@widgets/rbms/settings/game-account-panel')
const { RivalPanel } = await import('@widgets/rbms/settings/rival-panel')
const { SettingsGate } = await import('@widgets/rbms/settings/settings-gate')
const { SettingsTabs } = await import('@widgets/rbms/settings/settings-tabs')
const { SyncBlobPanel } = await import('@widgets/rbms/settings/sync-blob-panel')
const { TokenPanel } = await import('@widgets/rbms/settings/token-panel')

const { gameAccount, providerCard, recentSignIn, rivalPanel, syncBlobPanel, tokenPanel } = ko.settings
const { cancel, retry } = ko.pages.shared
const USER: SessionUser = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' }
const CONNECTION = {
    hub: { name: '홍길동', email: 'ho***@example.test', mark: '7d'.repeat(16) },
    account: { id: 'hong', name: '홍', linked_at: 1_780_000_000_000, has_password: true },
}
const TOKEN = { id: 'token-1', label: '집', created_at: 1, last_used_at: null }
const RIVAL = { id: 'kim', name: '김', total_plays: 1, rank_points: 0, extra: {} }
const CREDENTIAL: AiCredential = {
    provider: 'openai',
    key_hint: '1234',
    model: 'gpt',
    last_error_kind: null,
    last_validated_at: 1,
    created_at: 1,
}

let queryClient: QueryClient

const renderWithQuery = (element: ReactElement) => render(element, { wrapper: createQueryWrapper(queryClient) })
const nameOf = (template: string) => template.replace('{provider}', 'OpenAI')
const press = (button: HTMLElement) => {
    act(() => button.focus())
    fireEvent.click(button)
}
const confirm = async (name: string) => press(within(await screen.findByRole('alertdialog')).getByRole('button', { name }))
const expectFocus = (find: () => HTMLElement) => waitFor(() => expect(document.activeElement === find()).toBe(true))

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
    mock.restore()
})

test('토큰을 폐기하면 발급 버튼으로, 그만두면 누른 버튼으로 간다', async () => {
    let tokens = [TOKEN, { ...TOKEN, id: 'token-2', label: '밖' }]
    stubHub(({ method }) => {
        if (method === 'GET') return createDataResponse(tokens)
        tokens = tokens.slice(1)
        return new Response(null, { status: 204 })
    })
    renderWithQuery(<TokenPanel />)
    const [button] = await screen.findAllByRole('button', { name: tokenPanel.revoke })
    if (!button) throw new Error('폐기 버튼이 없다')
    press(button)
    await confirm(cancel)
    await expectFocus(() => button)

    press(button)
    await confirm(tokenPanel.revokeConfirm)
    await expectFocus(() => screen.getByRole('button', { name: tokenPanel.issue }))
    expect(screen.queryByText('집')).toBeNull()
})

test('라이벌을 지우면 입력칸으로 간다', async () => {
    let rivals = [RIVAL]
    stubHub(({ method }) => {
        if (method === 'PUT') rivals = []
        return Response.json(rivals)
    })
    renderWithQuery(<RivalPanel playerId='hong' />)
    press(await screen.findByRole('button', { name: rivalPanel.remove }))

    await expectFocus(() => screen.getByLabelText(rivalPanel.inputLabel))
})

test('동기화 내용을 닫으면 연 버튼으로 간다', async () => {
    stubHub(({ path }) =>
        path.endsWith('/config')
            ? Response.json({ name: 'config', format: 'json', content: '{}', updated_at: 1 })
            : createDataResponse({ keys: [{ key: 'config', format: 'json', size: 2, updated_at: 1 }] }),
    )
    renderWithQuery(<SyncBlobPanel playerId='hong' />)
    const button = await screen.findByRole('button', { name: syncBlobPanel.view })
    press(button)
    press(await screen.findByRole('button', { name: common.close }))

    await expectFocus(() => button)
})

test('AI 키를 등록하고 바꾸고 그만두고 지울 때마다 다음에 쓸 자리로 간다', async () => {
    let credentials: AiCredential[] = []
    stubHub(({ method, path }) => {
        if (path.endsWith('/settings')) return createDataResponse({ monthly_token_limit: null, default_provider: null, updated_at: null })
        if (method === 'GET') return createDataResponse(credentials)
        credentials = method === 'PUT' ? [CREDENTIAL] : []
        return method === 'PUT' ? createDataResponse(CREDENTIAL) : new Response(null, { status: 204 })
    })
    renderWithQuery(<AiCredentialPanel />)
    const input = await screen.findByLabelText<HTMLInputElement>(nameOf(providerCard.keyLabel))
    const findReplace = () => screen.getByRole('button', { name: nameOf(providerCard.replaceLabel) })
    act(() => input.focus())
    input.value = 'sk-test-0123456789'
    fireEvent.submit(input)
    await expectFocus(findReplace)

    press(findReplace())
    await expectFocus(() => screen.getByLabelText(nameOf(providerCard.newKeyLabel)))
    press(screen.getByRole('button', { name: cancel }))
    await expectFocus(findReplace)

    press(screen.getByRole('button', { name: nameOf(providerCard.removeLabel) }))
    await confirm(providerCard.removeConfirm)
    await expectFocus(() => screen.getByLabelText(nameOf(providerCard.keyLabel)))
})

test('다시 로그인하는 창을 닫으면 누른 버튼으로 간다', async () => {
    stubHub(({ method, path }) => {
        if (method !== 'GET') return createErrorResponse(403, 'SESSION_NOT_FRESH', 'x')
        return path === '/api/fe/account' ? createDataResponse(CONNECTION) : Response.json({ user: USER })
    })
    renderWithQuery(<GameAccountPanel userId={USER.id} />)
    const button = await screen.findByRole('button', { name: gameAccount.passwordChange })
    press(button)
    const input = await screen.findByLabelText(gameAccount.newPassword)
    fireEvent.change(input, { target: { value: '여덟글자비밀번호' } })
    fireEvent.submit(input)
    await screen.findByRole('heading', { name: recentSignIn.title })
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    await expectFocus(() => button)
})

test('연결을 끊으면 설정의 본문으로 간다', async () => {
    let isLinked = true
    stubHub(({ method, path }) => {
        if (method === 'DELETE') isLinked = false
        if (method === 'DELETE') return new Response(null, { status: 204 })
        if (path === '/api/fe/account') return createDataResponse(isLinked ? CONNECTION : { ...CONNECTION, account: null })
        return Response.json({ user: { ...USER, loginId: isLinked ? 'hong' : null } })
    })
    queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, { user: USER })
    renderWithQuery(
        <SettingsGate user={USER}>
            <GameAccountPanel userId={USER.id} />
        </SettingsGate>,
    )
    press(await screen.findByRole('button', { name: gameAccount.unlink }))
    await confirm(gameAccount.unlink)

    await expectFocus(() => screen.getByRole('group', { name: ko.pages.route.settings.title }))
})

test('다시 시도가 성공하면 탭의 본문으로 간다', async () => {
    let hasFailed = true
    stubHub(() => (hasFailed ? Response.json({}, { status: 500 }) : createDataResponse([TOKEN])))
    renderWithQuery(<SettingsTabs user={USER} initialTab='tokens' />)
    const button = await screen.findByRole('button', { name: retry })
    hasFailed = false
    press(button)

    expect(await screen.findByText(TOKEN.label)).toBeTruthy()
    await expectFocus(() => screen.getByRole('tabpanel'))
})
