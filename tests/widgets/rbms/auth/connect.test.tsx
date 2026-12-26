import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { LinkedAccount } from '@entities/rbms/account/account.schema'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const HUB = { name: ' 홍길동 ', email: 'ho***@example.test', mark: '7d'.repeat(16) }
const ACCOUNT: LinkedAccount = { id: 'player', name: '홍길동', linked_at: 0, has_password: true }
const USER = { id: 'hub-1', name: '홍길동', email: null, image: null, role: 'user', loginId: null }
const CREDENTIALS = { id: 'player', password: 'sample-password' }
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const refresh = mock()
const router = { refresh }

mockNextIntl(ko)
const { showError } = setUpFakeToast()
mock.module('@features/app-shell/page-frame', () => ({ PageFrame: ({ children }: ComponentProps<'div'>) => <div>{children}</div> }))
mock.module('@shared/i18n/navigation', () => ({
    Link: LinkStub,
    useRouter: () => router,
    getPathname: ({ href }: { href: string }) => href,
}))
const replace = spyOn(window.location, 'replace').mockImplementation(() => undefined)

const { Connect } = await import('@widgets/rbms/auth/connect')

const { connect, fields } = ko.browse.auth
let calls: HubCall[] = []
let user: typeof USER | null
let answer: () => Response

const open = (account: LinkedAccount | null = null, nextPath: string | null = '/ja/folders') =>
    render(<Connect userId={USER.id} hub={HUB} account={account} nextPath={nextPath} />, { wrapper: createQueryWrapper(new QueryClient()) })

const getSection = (name: string) => within(screen.getByRole('region', { name }))
const fill = (section: string, label: string, value: string) => fireEvent.change(getSection(section).getByLabelText(label), { target: { value } })
const click = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const getChanges = () => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])

const link = async () => {
    fill(connect.linkSection, fields.id, CREDENTIALS.id)
    fill(connect.linkSection, fields.password, CREDENTIALS.password)
    await click(connect.linkSubmit)
}

const create = async () => {
    fill(connect.createSection, fields.id, CREDENTIALS.id)
    fill(connect.createSection, fields.password, CREDENTIALS.password)
    fill(connect.createSection, fields.passwordConfirm, CREDENTIALS.password)
    await click(connect.createSubmit)
}

beforeEach(() => {
    replace.mockClear()
    refresh.mockClear()
    user = USER
    answer = () => createDataResponse(ACCOUNT)
    calls = stubHub(({ method, path }) => {
        if (path === '/api/auth/sign-out') return Response.json({ success: true })
        return method === 'GET' ? Response.json(user && { user }) : answer()
    })
})

afterAll(() => mock.restore())

test('쓰던 게임 계정을 이으면 가려던 화면으로 간다', async () => {
    open()
    expect(screen.getByText(HUB.email)).toBeTruthy()
    await link()

    await waitFor(() => expect(replace.mock.calls).toEqual([['/ja/folders']]))
    expect(getChanges()).toEqual([['POST', '/api/fe/account/link', CREDENTIALS]])
    expect(calls.find(({ method }) => method === 'POST')?.headers.get('x-hub-viewer')).toBe(HUB.mark)
})

test('hub 의 이름을 넣어 두고 이메일 없이 새로 만든다', async () => {
    open(null, null)
    expect(screen.queryByLabelText(fields.email) === null).toBe(true)
    await create()

    await waitFor(() => expect(replace.mock.calls).toEqual([['/']]))
    expect(getChanges()).toEqual([['POST', '/api/fe/account', { ...CREDENTIALS, name: '홍길동' }]])
})

test.each([
    ['틀린 비밀번호', 401, 'UNAUTHORIZED', ko.pages.auth.signInFailed, 1],
    ['정지로 볼 수 없는 거절', 403, 'FORBIDDEN', ko.server.error.FORBIDDEN, 1],
    ['hub 가 알아챈 다른 사람', 409, 'VIEWER_CHANGED', ko.server.error.VIEWER_CHANGED, 1],
    ['이미 이어진 계정', 409, 'GAME_ACCOUNT_LINKED', ko.server.error.GAME_ACCOUNT_LINKED, 1],
    ['멈춘 서버', 503, 'SERVICE_UNAVAILABLE', '서버를 점검하고 있습니다', 0],
])('%s 이면 이유를 알리고, 로그인이나 연결이 바뀌었을 수 있으면 다시 읽는다', async (_name, status, code, message, refreshCount) => {
    answer = () => createErrorResponse(status, code, '실패')
    open()
    await link()

    expect((await screen.findByRole('alert')).textContent).toContain(message)
    expect(refresh).toHaveBeenCalledTimes(refreshCount)
    expect(replace).not.toHaveBeenCalled()
})

test.each([
    ['로그아웃했으면', null],
    ['사람이 바뀌었으면', { ...USER, id: 'hub-2' }],
])('다른 탭에서 %s 앞사람의 내용을 치우고 다시 읽는다', async (_name, nextUser) => {
    user = nextUser
    open()

    await waitFor(() => expect(screen.queryByText(HUB.email) === null).toBe(true))
    expect(refresh).toHaveBeenCalledTimes(1)
})

describe.each([
    ['다른 사람으로 바뀐', { ...USER, id: 'hub-2' }, ko.server.error.VIEWER_CHANGED],
    ['로그인이 끝난', null, ko.pages.auth.signedOutMeanwhile],
])('다른 창에서 %s 것을 화면이 아직 모를 때', (_name, nextUser, message) => {
    test.each([
        ['잇기', link],
        ['만들기', create],
    ])('%s 를 누르면 보내지 않고 이유를 알린 뒤 다시 읽는다', async (_action, submit) => {
        open()
        await waitFor(() => expect(calls).toHaveLength(1))
        await act(async () => undefined)
        user = nextUser
        await submit()

        await waitFor(() => expect(showError.mock.calls).toEqual([[message]]))
        expect(getChanges()).toEqual([])
        expect(replace).not.toHaveBeenCalled()
        expect(screen.queryByText(HUB.email) === null).toBe(true)
        expect(refresh).toHaveBeenCalledTimes(1)
    })
})

test('이어진 계정이 있으면 어느 계정인지만 보인다', () => {
    open(ACCOUNT, null)

    expect(screen.getByText(connect.connectedDescription.replace('{id}', ACCOUNT.id))).toBeTruthy()
    expect(screen.getByRole('link', { name: connect.continue }).getAttribute('href')).toBe('/')
    expect(screen.queryByRole('button', { name: connect.linkSubmit }) === null).toBe(true)
})

test('로그아웃하면 다시 읽지 않고 첫 화면으로 간다', async () => {
    open()
    await click(ko.common.shell.signOut)

    await waitFor(() => expect(replace.mock.calls).toEqual([['/']]))
    expect(refresh).not.toHaveBeenCalled()
})
