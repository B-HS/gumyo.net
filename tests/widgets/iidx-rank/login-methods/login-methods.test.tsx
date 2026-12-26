import { afterAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { Connection } from '@entities/iidx-rank/account/account.dto'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IdentityTransitionProvider } from '@shared/iidx-rank/providers/identity-transition-provider'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const HUB = { name: '홍길동', email: 'pl***@example.test' }
const LINKED = { handle: 'player', email: 'player@example.test', hasPassword: true, linkedAt: '2026-12-26T00:00:00.000Z', isEmpty: false }
const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_ID = '22222222-2222-4222-8222-222222222222'
const PROFILE = { userId: VIEWER_ID, handle: 'player', name: '홍길동', bio: '', isPublic: false, avatarKey: null, avatarUrl: null }
const NEW_PASSWORD = 'another-password'
const GITHUB_LINK_LABEL = ko.account.linkWith.replace('{provider}', ko.auth.providerGithub)
const GITHUB_SIGN_IN_LABEL = ko.auth.socialContinue.replace('{provider}', ko.auth.providerGithub)
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const refetchSession = mock()

mockNextIntl(ko)
mock.module('@entities/auth/auth-client', () => ({ authClient: { useSession: () => ({ refetch: refetchSession }) } }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))
const { showSuccess, showError } = setUpFakeToast()
const assign = spyOn(window.location, 'assign').mockImplementation(() => undefined)

const { LoginMethods } = await import('@widgets/iidx-rank/login-methods/login-methods')

const TransitionState: FC = () => <output>{String(useIdentityTransition().isPending)}</output>

let calls: HubCall[] = []
let answerChange: () => Response
let signedInId = VIEWER_ID

const open = (connection: Connection | null) => {
    calls = stubHub(({ method, path }) => {
        if (path.startsWith('/api/auth/start')) return new Response(null, { status: 302 })
        if (method !== 'GET') return answerChange()
        if (path === '/api/profiles/me') return createDataResponse({ ...PROFILE, userId: signedInId })
        return connection ? createDataResponse(connection) : createErrorResponse(503, 'SERVICE_UNAVAILABLE', '실패')
    })
    render(
        <IdentityTransitionProvider>
            <LoginMethods viewerId={VIEWER_ID} />
            <TransitionState />
        </IdentityTransitionProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
}

const click = async (name: string) => {
    const button = await screen.findByRole('button', { name })
    await act(async () => fireEvent.click(button))
}
const getChanges = () => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])
const savePassword = async (password: string) => {
    await click(ko.account.passwordChange)
    fireEvent.change(screen.getByLabelText(ko.account.newPasswordLabel), { target: { value: password } })
    await click(ko.account.passwordSubmit)
}
const unlink = async () => {
    await click(ko.account.unlink)
    await act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: ko.account.unlink })))
}

beforeEach(() => {
    assign.mockClear()
    refetchSession.mockClear()
    signedInId = VIEWER_ID
    answerChange = () => createDataResponse({ hub: HUB, account: LINKED })
})
afterAll(() => mock.restore())

test('비밀번호로 들어왔고 잇지 않았으면, 로그인이 끝난다고 확인받은 뒤에 떠난다', async () => {
    open({ hub: null, account: { ...LINKED, linkedAt: null } })
    await click(GITHUB_LINK_LABEL)
    expect(within(screen.getByRole('alertdialog')).getByText(ko.account.linkConfirmDescription)).toBeTruthy()
    expect(assign).not.toHaveBeenCalled()

    await click(ko.account.continue)
    expect(assign.mock.calls).toEqual([['/api/auth/start?provider=github&next=%2Fconnect']])
    expect(screen.queryByRole('button', { name: ko.account.passwordChange })).toBeNull()
})

test.each([
    ['머무르면 다시 누를 수 있다', true],
    ['묻지 않고 떠나면 떠나는 중으로 둔다', false],
])('떠나기 전에 묻는 화면에서 %s', async (_name, isAsked) => {
    const ask = (event: Event) => isAsked && event.preventDefault()
    window.addEventListener('beforeunload', ask)
    open({ hub: null, account: { ...LINKED, linkedAt: null } })
    await click(GITHUB_LINK_LABEL)
    await click(ko.account.continue)
    const [button] = screen.getAllByRole('button')
    expect(button?.getAttribute('aria-busy')).toBe('true')

    await act(async () => {
        window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
        await Bun.sleep(5)
    })
    window.removeEventListener('beforeunload', ask)
    expect(button?.getAttribute('aria-busy') === 'true').toBe(!isAsked)
})

test('비밀번호로 들어왔고 이미 이었으면 언제인지와 문의할 곳을 보인다', async () => {
    open({ hub: null, account: LINKED })

    expect(await screen.findByText('2026년 12월 26일에 연결했습니다.')).toBeTruthy()
    expect(screen.getByText(ko.account.linkedHelp, { exact: false })).toBeTruthy()
    expect(screen.queryAllByRole('button')).toEqual([])
})

test('비밀번호를 바꾸면 다른 로그인도 끊는 것이 기본이다', async () => {
    open({ hub: HUB, account: LINKED })
    await savePassword('short')
    expect(screen.getByText(ko.auth.passwordTooShort)).toBeTruthy()
    expect(getChanges()).toEqual([])

    fireEvent.change(screen.getByLabelText(ko.account.newPasswordLabel), { target: { value: NEW_PASSWORD } })
    await click(ko.account.passwordSubmit)
    await waitFor(() => expect(showSuccess.mock.calls).toEqual([[ko.account.passwordSuccess]]))
    expect(getChanges()).toEqual([['PUT', '/api/account/password', { password: NEW_PASSWORD, revokeOthers: true }]])
    expect(screen.queryByRole('dialog')).toBeNull()
})

test.each([
    ['비밀번호 바꾸기', () => savePassword(NEW_PASSWORD)],
    ['끊기', unlink],
])('%s 에 최근 로그인이 필요하면 다시 로그인하게 한다', async (_name, change) => {
    answerChange = () => createErrorResponse(403, 'SESSION_NOT_FRESH', '실패')
    window.history.replaceState(null, '', '/ja/settings')
    open({ hub: HUB, account: LINKED })
    await change()

    const dialog = await screen.findByRole('dialog', { name: ko.account.recentSignInTitle })
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: GITHUB_SIGN_IN_LABEL })))
    expect(assign.mock.calls).toEqual([['/api/auth/start?provider=github&next=%2Fja%2Fsettings&fresh=1']])
    expect(showError).not.toHaveBeenCalled()
    window.history.replaceState(null, '', '/')
})

test.each([
    ['비밀번호 바꾸기', () => savePassword(NEW_PASSWORD)],
    ['끊기', unlink],
])('다른 탭에서 다른 계정으로 로그인했으면 %s 를 보내지 않고 알린다', async (_name, change) => {
    signedInId = OTHER_ID
    open({ hub: HUB, account: LINKED })
    await change()

    await waitFor(() => expect(showError.mock.calls).toEqual([[ko.auth.viewerChanged]]))
    expect(getChanges()).toEqual([])
    expect(showSuccess).not.toHaveBeenCalled()
})

test.each([
    ['비밀번호 바꾸기', () => savePassword(NEW_PASSWORD)],
    ['끊기', unlink],
])('%s 는 화면에 보인 계정을 함께 보낸다', async (_name, change) => {
    open({ hub: HUB, account: LINKED })
    await change()

    await waitFor(() => expect(getChanges()).toHaveLength(1))
    expect(calls.find(({ method }) => method !== 'GET')?.headers.get('X-Viewer-Id')).toBe(VIEWER_ID)
})

test('비밀번호를 저장하지 못하면 창에 이유를 남긴다', async () => {
    answerChange = () => createErrorResponse(429, 'RATE_LIMITED', '실패')
    open({ hub: HUB, account: LINKED })
    await savePassword(NEW_PASSWORD)

    expect((await within(screen.getByRole('dialog')).findByRole('alert')).textContent).toContain(ko.auth.errors.RATE_LIMITED)
})

test('끊으면 알리고 세션을 다시 읽는다', async () => {
    open({ hub: HUB, account: LINKED })
    await unlink()

    await waitFor(() => expect(showSuccess.mock.calls).toEqual([[ko.account.unlinkSuccess]]))
    expect(getChanges()).toEqual([['DELETE', '/api/account/link', undefined]])
    expect(refetchSession).toHaveBeenCalledTimes(1)
    expect(screen.getByText('true')).toBeTruthy()
})

test('비밀번호가 없는 빈 계정은 끊을 수 없고 옛 계정으로 바꿀 수 있다', async () => {
    open({ hub: HUB, account: { ...LINKED, email: null, hasPassword: false, isEmpty: true } })

    expect((await screen.findByRole('link', { name: ko.account.linkSection })).getAttribute('href')).toBe('/connect')
    expect(screen.queryAllByRole('button')).toEqual([])
})

test('관리자가 비밀번호를 비운 계정은 새로 정할 수 있다', async () => {
    open({ hub: HUB, account: { ...LINKED, hasPassword: false } })

    expect(await screen.findByRole('button', { name: ko.account.passwordSet })).toBeTruthy()
    expect(screen.queryByRole('button', { name: ko.account.unlink })).toBeNull()
})

test('불러오지 못하면 빈 칸 대신 다시 시도하게 한다', async () => {
    open(null)

    expect(await screen.findByText(ko.account.methodsLoadError)).toBeTruthy()
    expect(screen.getByRole('button', { name: ko.common.retry })).toBeTruthy()
})
