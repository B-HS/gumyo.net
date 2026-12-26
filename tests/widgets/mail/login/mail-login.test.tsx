import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const respond = mock<(path: string, body: unknown) => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respond) }))

const { showError } = setUpFakeToast()
const { MailLogin } = await import('@widgets/mail/login/mail-login.client')

const LOGIN_FAILED = 'Login failed. Please try again.'
const { origin } = window.location

const renderLogin = (hasReturnError = false) => render(<MailLogin hasReturnError={hasReturnError} />, { wrapper: MailIntlWrapper })
const getLoginButton = () => screen.getByRole('button', { name: /Login with GitHub/ })
const pressLogin = () => act(async () => fireEvent.click(getLoginButton()))

beforeEach(() => {
    respond.mockReset()
    respond.mockImplementation(async () => Response.json({ url: 'https://provider.example/authorize', redirect: false }))
    window.history.replaceState(null, '', '/ko/login')
})

describe('메일 로그인 화면', () => {
    it('메일 화면으로 돌아오고 실패하면 로그인 화면으로 돌아오는 GitHub 로그인을 요청한다', async () => {
        renderLogin()

        await pressLogin()

        expect(respond.mock.calls).toEqual([
            ['/api/auth/sign-in/social', { provider: 'github', callbackURL: `${origin}/mail`, errorCallbackURL: `${origin}/ko/login` }],
        ])
    })

    it.each([
        ['HTTP 오류', async () => Response.json({ message: 'Internal Server Error' }, { status: 500 })],
        ['연결 실패', () => Promise.reject(new Error('network'))],
    ])('%s 이면 토스트를 띄우고 버튼을 되살린다', async (_name, answer) => {
        respond.mockImplementation(answer)
        renderLogin()

        await pressLogin()

        await waitFor(() => expect(showError.mock.calls).toEqual([[LOGIN_FAILED]]))
        expect(getLoginButton().getAttribute('aria-disabled')).toBeNull()
    })

    it.each([
        [429, 'Too many requests. Please try again in 37 seconds'],
        [503, 'The service is not available right now. Please try again in 37 seconds'],
    ])('%p 로 막히면 기다릴 시간을 알린다', async (status, message) => {
        respond.mockImplementation(async () => new Response(null, { status, headers: { 'Retry-After': '37' } }))
        renderLogin()

        await pressLogin()

        await waitFor(() => expect(showError.mock.calls).toEqual([[message]]))
    })

    it('성공하면 이동을 기다리는 동안 다시 누를 수 없다', async () => {
        renderLogin()

        await pressLogin()
        await pressLogin()

        expect(respond).toHaveBeenCalledTimes(1)
        expect(within(getLoginButton()).getByRole('status', { name: 'Loading...' })).toBeDefined()
        expect(showError).not.toHaveBeenCalled()
    })

    it('GitHub 에서 실패해 돌아오면 토스트로 알린다', async () => {
        renderLogin(true)

        await waitFor(() => expect(showError.mock.calls).toEqual([[LOGIN_FAILED]]))
    })

    it('카드의 제목이 h1 이고 카드의 이름이 된다', () => {
        renderLogin()

        expect(screen.getByRole('region', { name: 'Login' }).contains(screen.getByRole('heading', { level: 1, name: 'Login' }))).toBe(true)
        expect(showError).not.toHaveBeenCalled()
    })
})
