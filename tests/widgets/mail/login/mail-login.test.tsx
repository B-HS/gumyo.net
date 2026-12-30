import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import type { MailLoginProps } from '@widgets/mail/login/mail-login.client'

const respond = mock<(path: string, body: unknown) => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respond) }))
mock.module('next/navigation', () => ({ useRouter: () => ({ refresh: mock() }) }))

const { MailLogin } = await import('@widgets/mail/login/mail-login.client')

const { origin } = window.location

const renderLogin = (props: Partial<MailLoginProps> = {}) =>
    render(<MailLogin user={null} errorMessage={null} {...props} />, { wrapper: createMailWrapper() })
const pressLogin = () => act(async () => fireEvent.click(screen.getByRole('button', { name: /Continue with GitHub/ })))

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
            [
                '/api/auth/sign-in/social',
                { provider: 'github', callbackURL: `${origin}/mail`, errorCallbackURL: `${origin}/ko/login?next=%2Fmail&provider=github` },
            ],
        ])
    })

    it('연결하지 못하면 화면에 이유를 남긴다', async () => {
        respond.mockImplementation(() => Promise.reject(new Error('network')))
        renderLogin()

        await pressLogin()

        await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Could not reach the server.'))
    })

    it('실패하고 돌아오면 이유를 보이고 GitHub 로 다시 시도한다', async () => {
        renderLogin({ errorMessage: 'You cancelled signing in.' })

        expect(screen.getByRole('alert').textContent).toContain('You cancelled signing in.')
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Try again' })))
        expect(respond).toHaveBeenCalledTimes(1)
    })

    it('이미 로그인했으면 메일로 가는 링크를 보인다', () => {
        renderLogin({ user: { name: 'Haneul' } })

        expect(screen.getByRole('alert').textContent).toContain('Signed in as Haneul')
        expect(screen.getByRole('link', { name: 'Go back' }).getAttribute('href')).toBe('/mail')
    })
})
