import { afterAll, afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps, FC } from 'react'
import type { LinkedAccount } from '@entities/iidx-rank/account/account.dto'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const HUB = { name: ' 홍길동 ', email: 'pl***@example.test', mark: '0123456789abcdef0123456789abcdef' }
const ACCOUNT: LinkedAccount = { handle: 'player', email: null, hasPassword: false, linkedAt: '2026-12-26T00:00:00.000Z', isEmpty: false }
const CREDENTIALS = { email: 'player@example.test', password: 'sample-password' }
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const refresh = mock()
const signOut = mock(async () => ({ error: null }))

mockNextIntl(ko)
mock.module('@entities/auth/auth-client', () => ({ authClient: { signOut } }))
mock.module('@features/app-shell/page-frame', () => ({ PageFrame: ({ children }: ComponentProps<'div'>) => <div>{children}</div> }))
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, getPathname: ({ href }: { href: string }) => href }))
const replace = spyOn(window.location, 'replace').mockImplementation(() => undefined)

const assign = spyOn(window.location, 'assign').mockImplementation(() => undefined)

const { Connect } = await import('@widgets/iidx-rank/connect/connect')

let calls: HubCall[] = []
let answer: () => Response

const open = (account: LinkedAccount | null, nextPath: string | null = '/ja/import') =>
    render(<Connect hub={HUB} account={account} nextPath={nextPath} />, { wrapper: createQueryWrapper(new QueryClient()) })

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const getChanges = () => calls.filter(({ path }) => path.startsWith('/api/account')).map(({ method, path, body }) => [method, path, body])
const link = async () => {
    fill(ko.auth.emailLabel, CREDENTIALS.email)
    fill(ko.auth.passwordLabel, CREDENTIALS.password)
    await click(ko.account.linkSubmit)
}

beforeEach(() => {
    replace.mockClear()
    assign.mockClear()
    refresh.mockClear()
    answer = () => createDataResponse({ hub: HUB, account: ACCOUNT })
    calls = stubHub(({ path }) => (path.startsWith('/api/auth/start') ? new Response(null, { status: 302 }) : answer()))
})

afterEach(() => mock.clearAllMocks())
afterAll(() => mock.restore())

test('누구로 들어왔는지 보이고, 옛 계정을 이으면 가려던 곳으로 간다', async () => {
    open(null)
    expect(screen.getByText(HUB.email)).toBeTruthy()
    await link()

    await waitFor(() => expect(replace.mock.calls).toEqual([['/ja/import']]))
    expect(getChanges()).toEqual([['POST', '/api/account/link', CREDENTIALS]])
})

test('hub 의 이름을 닉네임으로 넣어 두고, 새로 만들면 가려던 곳으로 간다', async () => {
    open(null, null)
    expect(screen.getByLabelText<HTMLInputElement>(ko.auth.nameLabel).value).toBe('홍길동')
    fill(ko.auth.nameLabel, ' 새 이름 ')
    await click(ko.account.createSubmit)

    await waitFor(() => expect(replace.mock.calls).toEqual([['/']]))
    expect(getChanges()).toEqual([['POST', '/api/account', { name: '새 이름' }]])
})

test.each([
    [401, 'INVALID_EMAIL_OR_PASSWORD', ko.auth.errors.INVALID_EMAIL_OR_PASSWORD],
    [403, 'BANNED_USER', ko.auth.errors.BANNED_USER],
    [409, 'ACCOUNT_LINKED', ko.account.errors.ACCOUNT_LINKED],
    [429, 'RATE_LIMITED', ko.auth.errors.RATE_LIMITED],
    [503, 'SERVICE_UNAVAILABLE', ko.auth.errors.SERVICE_UNAVAILABLE],
])('잇기가 %i %s 로 실패하면 이유를 알리고 머무른다', async (status, code, message) => {
    answer = () => createErrorResponse(status, code, '실패')
    open(null)
    await link()

    expect((await screen.findByRole('alert')).textContent).toContain(message)
    expect(screen.getByLabelText<HTMLInputElement>(ko.auth.emailLabel).value).toBe(CREDENTIALS.email)
    expect(replace).not.toHaveBeenCalled()
})

test.each([
    ['잇기', link],
    ['새로 만들기', () => click(ko.account.createSubmit)],
])('%s 에 화면에 보인 사람을 함께 보내고, hub 가 다른 사람이라고 하면 화면을 새로 읽는다', async (_name, change) => {
    answer = () => createErrorResponse(409, 'VIEWER_CHANGED', '실패')
    open(null)
    await change()

    expect((await screen.findByRole('alert')).textContent).toContain(ko.auth.viewerChanged)
    expect(calls.map(({ headers }) => headers.get('X-Hub-Viewer'))).toEqual([HUB.mark])
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(replace).not.toHaveBeenCalled()
})

test('다른 사람의 화면으로 바뀌면 앞 사람이 넣은 이메일과 비밀번호를 비우고 이유는 남긴다', async () => {
    answer = () => createErrorResponse(409, 'VIEWER_CHANGED', '실패')
    const { rerender } = open(null)
    await link()
    await screen.findByRole('alert')
    rerender(<Connect hub={{ ...HUB, mark: 'fedcba9876543210fedcba9876543210' }} account={null} nextPath='/ja/import' />)

    expect(screen.getByLabelText<HTMLInputElement>(ko.auth.emailLabel).value).toBe('')
    expect(screen.getByLabelText<HTMLInputElement>(ko.auth.passwordLabel).value).toBe('')
    expect(screen.getByRole('alert').textContent).toContain(ko.auth.viewerChanged)
    await click(ko.account.linkSubmit)
    expect(getChanges()).toHaveLength(1)
})

test.each(['AUTH_REQUIRED', 'HUB_SESSION_REQUIRED'])('%s 로 로그인이 끝났으면 가려던 곳을 들고 다시 로그인하게 한다', async (code) => {
    answer = () => createErrorResponse(401, code, '실패')
    open(null)
    await click(ko.account.createSubmit)

    expect((await screen.findByRole('alert')).textContent).toBe(ko.account.errors.AUTH_REQUIRED)
    expect(screen.queryByText(HUB.email)).toBeNull()
    await click(ko.auth.socialContinue.replace('{provider}', ko.auth.providerGithub))
    expect(assign.mock.calls).toEqual([['/api/auth/start?provider=github&next=%2Fja%2Fimport']])
})

test('틀린 비밀번호가 쌓이면 기다릴 시간을 알린다', async () => {
    answer = () =>
        Response.json({ success: false, error: { code: 'TOO_MANY_ATTEMPTS', message: '실패', details: { retryAfter: 1800 } } }, { status: 429 })
    open(null)
    await link()

    expect((await screen.findByRole('alert')).textContent).toContain('30분 뒤에')
})

test('다른 탭에서 먼저 만들었으면 새로 고치게 한다', async () => {
    answer = () => createErrorResponse(409, 'ACCOUNT_LINKED', '실패')
    open(null)
    await click(ko.account.createSubmit)

    expect((await screen.findByRole('alert')).textContent).toContain(ko.account.errors.ALREADY_CREATED)
})

test.each([
    ['자료가 있으면 잇기를 보이지 않는다', false],
    ['비어 있으면 옛 계정으로 바꿀 수 있다', true],
])('이미 계정이 있을 때 %s', (_name, isEmpty) => {
    open({ ...ACCOUNT, isEmpty }, null)

    expect(screen.getByText(/@player/)).toBeTruthy()
    expect(screen.getByRole('link', { name: ko.account.continue }).getAttribute('href')).toBe('/')
    expect(screen.queryByRole('button', { name: ko.account.createSubmit })).toBeNull()
    expect(screen.queryByRole('button', { name: ko.account.linkSubmit }) !== null).toBe(isEmpty)
})

test('로그아웃하면 첫 화면으로 간다', async () => {
    open(null)
    await click(ko.navigation.signOut)

    await waitFor(() => expect(replace.mock.calls).toEqual([['/']]))
    expect(signOut).toHaveBeenCalledTimes(1)
})
