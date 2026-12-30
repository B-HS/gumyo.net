import { afterAll, beforeEach, expect, spyOn, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { readStoredValue } from '@shared/hooks/use-stored-value'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const CREDENTIALS = { id: 'player', password: 'sample-password' }
const USER = { id: 'user-1', login_id: 'player', name: '홍길동', role: 'user' }
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
const { showSuccess } = setUpFakeToast()
mock.module('@shared/i18n/navigation', () => ({
    Link: LinkStub,
    getPathname: ({ href, locale }: { href: string; locale: string }) => (locale === 'ko' ? href : `/${locale}${href}`),
}))
const assign = spyOn(window.location, 'assign').mockImplementation(() => undefined)
const replace = spyOn(window.location, 'replace').mockImplementation(() => undefined)

const { Login } = await import('@widgets/rbms/auth/login')
const { Signup } = await import('@widgets/rbms/auth/signup')
const { SignedUpNotice } = await import('@features/rbms/auth/signed-up-notice')
const { SIGNED_UP_NAME_STORAGE_KEY } = await import('@features/rbms/auth/signed-up-name.constant')

const { auth } = ko.browse
let calls: HubCall[] = []
let answer: () => Response
let answerStart: () => Response

const openLogin = (returnedErrorCode: string | null = null) =>
    render(<Login nextPath='/ja/folders' returnedErrorCode={returnedErrorCode} />, { wrapper: createQueryWrapper(new QueryClient()) })
const openSignup = () => render(<Signup />, { wrapper: createQueryWrapper(new QueryClient()) })

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const getChanges = () => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])

const signIn = async () => {
    fill(auth.fields.id, CREDENTIALS.id)
    fill(auth.fields.password, CREDENTIALS.password)
    await click(auth.login)
}

const signUp = async ({ id = CREDENTIALS.id, passwordConfirm = CREDENTIALS.password } = {}) => {
    fill(auth.fields.id, id)
    fill(auth.fields.email, 'player@example.test')
    fill(auth.fields.displayName, USER.name)
    fill(auth.fields.password, CREDENTIALS.password)
    fill(auth.fields.passwordConfirm, passwordConfirm)
    await click(auth.signup)
}

beforeEach(() => {
    assign.mockClear()
    replace.mockClear()
    answer = () => createDataResponse({ user: USER })
    answerStart = () => new Response(null, { status: 302 })
    calls = stubHub(({ method, path }) => {
        if (path.startsWith('/api/auth/start')) return answerStart()
        return method === 'GET' ? Response.json(null) : answer()
    })
})

afterAll(() => mock.restore())

test('게임의 아이디와 비밀번호가 GitHub 와 Google 보다 먼저 나온다', () => {
    openLogin()

    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
        '',
        auth.login,
        auth.socialContinue.replace('{provider}', 'GitHub'),
        auth.socialContinue.replace('{provider}', 'Google'),
    ])
    expect(screen.getByRole('link', { name: auth.toSignup }).getAttribute('href')).toBe('/signup')
})

test('로그인하면 가려던 화면을 문서로 연다', async () => {
    openLogin()
    await signIn()

    await waitFor(() => expect(assign.mock.calls).toEqual([['/ja/folders']]))
    expect(getChanges()).toEqual([['POST', '/api/fe/auth/login', CREDENTIALS]])
})

test('로그인한 뒤 다음 화면이 열릴 때까지 다시 보내지 않고, 뒤로 돌아오면 풀린다', async () => {
    openLogin()
    await signIn()
    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1))
    await act(async () => undefined)

    const form = screen.getByLabelText(auth.fields.id).closest('form')
    if (form === null) throw new Error('로그인 폼이 없다')
    await act(async () => fireEvent.submit(form))
    await click(auth.socialContinue.replace('{provider}', 'GitHub'))
    expect(getChanges()).toHaveLength(1)
    expect(assign).toHaveBeenCalledTimes(1)

    act(() => {
        window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
    })
    await screen.findByRole('button', { name: auth.login })
    await click(auth.login)
    await waitFor(() => expect(getChanges()).toHaveLength(2))
})

test('빈 칸과 짧은 비밀번호는 보내지 않는다', async () => {
    openLogin()
    fill(auth.fields.password, 'short')
    await click(auth.login)

    expect(await screen.findByText(auth.errors.idRequired)).toBeTruthy()
    expect(screen.getByText(auth.errors.passwordMin.replace('{min}', '8'))).toBeTruthy()
    expect(getChanges()).toEqual([])
})

test.each([
    [401, 'UNAUTHORIZED', undefined, ko.pages.auth.signInFailed],
    [403, 'FORBIDDEN', undefined, ko.pages.auth.signInBanned],
    [429, 'RATE_LIMITED', { reason: 'account_attempts', retryAfterSeconds: 1800 }, '여러 번 들어왔습니다. 30분 후'],
    [429, 'RATE_LIMITED', { retryAfterSeconds: 40 }, '요청이 너무 많습니다. 40초 후'],
    [500, 'INTERNAL_ERROR', undefined, ko.server.error.INTERNAL_ERROR],
])('로그인이 %i %s 로 실패하면 이유를 알리고 머무른다', async (status, code, details, message) => {
    answer = () => Response.json({ success: false, error: { code, message: '서버의 문장', details } }, { status })
    openLogin()
    await signIn()

    expect((await screen.findByRole('alert')).textContent).toContain(message)
    expect(assign).not.toHaveBeenCalled()
})

test.each([
    ['BANNED_USER', ko.pages.auth.signInBanned],
    ['access_denied', '로그인을 취소했습니다.'],
    ['state_mismatch', '브라우저가 쿠키를 막았거나 로그인하는 데 너무 오래 걸렸습니다. 쿠키를 허용한 뒤 다시 시도해 주세요.'],
    ['<b>모르는 값</b>', '로그인을 끝내지 못했습니다. 잠시 뒤 다시 시도해 주세요.'],
])('hub 에서 %s 로 돌아오면 이유를 보이고, 비밀번호로 로그인하면 지운다', async (code, message) => {
    openLogin(code)
    expect(screen.getByRole('alert').textContent).toBe(`${auth.loginFailed}${message}`)

    answer = () => createErrorResponse(401, 'UNAUTHORIZED', '실패')
    await signIn()
    await waitFor(() =>
        expect(screen.getAllByRole('alert').map(({ textContent }) => textContent)).toEqual([auth.loginFailed + ko.pages.auth.signInFailed]),
    )
})

test('GitHub 로 떠날 때 가려던 화면을 넘기고, 열리지 않으면 머무른다', async () => {
    openLogin()
    const name = auth.socialContinue.replace('{provider}', 'GitHub')
    answerStart = () => new Response(null, { status: 503 })
    await click(name)
    expect((await screen.findByRole('alert')).textContent).toContain(ko.pages.auth.socialUnavailable)
    expect(assign).not.toHaveBeenCalled()

    answerStart = () => new Response(null, { status: 302 })
    await click(name)
    await waitFor(() => expect(assign.mock.calls).toEqual([['/api/auth/start?provider=github&next=%2Fja%2Ffolders']]))
})

test('가입하면 비밀번호 확인을 빼고 보내고 설정으로 간다', async () => {
    openSignup()
    await signUp()

    await waitFor(() => expect(replace.mock.calls).toEqual([['/settings']]))
    expect(getChanges()).toEqual([['POST', '/api/fe/auth/register', { ...CREDENTIALS, email: 'player@example.test', name: USER.name }]])
})

test('가입한 알림은 다음 화면에서 한 번만 나온다', async () => {
    openSignup()
    await signUp()
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1))
    expect(showSuccess).not.toHaveBeenCalled()

    render(<SignedUpNotice />)
    await waitFor(() => expect(showSuccess.mock.calls).toEqual([[auth.signedUp.replace('{name}', USER.name)]]))
    expect(readStoredValue(SIGNED_UP_NAME_STORAGE_KEY)).toBeNull()
})

test('가입할 때 아이디의 글자와 두 비밀번호를 확인한다', async () => {
    openSignup()
    await signUp({ id: '한글 아이디', passwordConfirm: 'other-password' })

    expect(await screen.findByText(auth.errors.idPattern)).toBeTruthy()
    expect(screen.getByText(auth.errors.passwordMismatch)).toBeTruthy()
    expect(getChanges()).toEqual([])
})

test.each(['guest', 'Guest'])('서버가 받지 않는 아이디 %s 는 보내지 않고 이유를 알린다', async (id) => {
    openSignup()
    await signUp({ id })

    expect(await screen.findByText('이 아이디는 사용할 수 없습니다. 다른 아이디를 입력하세요')).toBeTruthy()
    expect(getChanges()).toEqual([])
})

test('있는 아이디로 가입하면 이유를 알린다', async () => {
    answer = () => createErrorResponse(409, 'IR_ACCOUNT_EXISTS', '실패')
    openSignup()
    await signUp()

    expect((await screen.findByRole('alert')).textContent).toBe(`${auth.signupFailed}${ko.server.error.IR_ACCOUNT_EXISTS}`)
    expect(replace).not.toHaveBeenCalled()
})
