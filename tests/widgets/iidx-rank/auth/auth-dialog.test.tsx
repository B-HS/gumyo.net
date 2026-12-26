import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { IidxSocialProvider } from '@shared/iidx-rank/constants/auth'
import ko from '@shared/iidx-rank/messages/ko.json'
import { SocialProvidersProvider } from '@shared/iidx-rank/providers/social-providers-provider'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const respond = mock<(path: string, body: unknown) => Promise<Response>>()
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respond) }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))
const { showSuccess } = setUpFakeToast()

const { AuthDialog } = await import('@widgets/iidx-rank/auth/auth-dialog')
const { SignInPrompt } = await import('@widgets/iidx-rank/auth/sign-in-prompt')

const EMAIL = 'player@example.com'
const PASSWORD = 'sample-password'
const OPEN_LABEL = '열기'
const { origin } = window.location

const clickButton = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const submit = () => act(async () => screen.getByLabelText<HTMLInputElement>(ko.auth.emailLabel).form?.requestSubmit())
const readTitle = () => screen.getByRole('heading').textContent

const openDialog = (providers: readonly IidxSocialProvider[] = []) => {
    render(
        <SocialProvidersProvider providers={providers}>
            <AuthDialog>
                <button type='button'>{OPEN_LABEL}</button>
            </AuthDialog>
        </SocialProvidersProvider>,
    )
    clickButton(OPEN_LABEL)
}

const fillSignIn = () => {
    fill(ko.auth.emailLabel, EMAIL)
    fill(ko.auth.passwordLabel, PASSWORD)
}

beforeEach(() => {
    respond.mockReset()
    respond.mockImplementation(async () => Response.json({}))
})

afterEach(() => window.history.replaceState(null, '', '/'))

describe('이메일 로그인', () => {
    test('성공하면 알리고 닫는다', async () => {
        openDialog()
        fillSignIn()
        await submit()

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(respond.mock.calls[0]).toEqual(['/api/auth/sign-in/email', { email: EMAIL, password: PASSWORD }])
        expect(showSuccess.mock.calls).toEqual([[ko.auth.signInSuccess]])
    })

    test.each([
        [
            '틀린 비밀번호',
            async () => Response.json({ code: 'INVALID_EMAIL_OR_PASSWORD' }, { status: 401 }),
            ko.auth.errors.INVALID_EMAIL_OR_PASSWORD,
        ],
        ['잦은 요청', async () => new Response(null, { status: 429 }), ko.auth.errors.RATE_LIMITED],
        ['끊긴 연결', () => Promise.reject(new TypeError('Failed to fetch')), ko.auth.errors.NETWORK_ERROR],
    ])('%s 는 문구를 보이고 입력을 남긴다', async (_name, reply, message) => {
        respond.mockImplementation(reply)
        openDialog()
        fillSignIn()
        await submit()

        const alert = await screen.findByRole('alert')
        const email = screen.getByLabelText<HTMLInputElement>(ko.auth.emailLabel)
        expect(alert.textContent).toContain(message)
        expect(email.value).toBe(EMAIL)
        expect(email.getAttribute('aria-describedby')).toBe(alert.id)
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('입력이 틀리면 요청하지 않는다', async () => {
        openDialog()
        fill(ko.auth.emailLabel, 'player')
        fill(ko.auth.passwordLabel, 'short')
        await submit()

        expect(await screen.findByText(ko.auth.emailInvalid)).toBeTruthy()
        expect(screen.getByText(ko.auth.passwordTooShort)).toBeTruthy()
        expect(respond).not.toHaveBeenCalled()
    })
})

describe('가입', () => {
    test('이름의 앞뒤 공백을 지워 보내고 이미 있는 이메일을 알린다', async () => {
        respond.mockImplementation(async () => Response.json({ code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' }, { status: 422 }))
        openDialog()
        clickButton(ko.auth.switchToSignUp)
        fill(ko.auth.nameLabel, '  player ')
        fillSignIn()
        await submit()

        expect((await screen.findByRole('alert')).textContent).toContain(ko.auth.errors.USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL)
        expect(respond.mock.calls[0]).toEqual(['/api/auth/sign-up/email', { name: 'player', email: EMAIL, password: PASSWORD }])

        clickButton(ko.auth.switchToSignIn)
        expect(screen.queryByRole('alert')).toBeNull()
    })

    test('빈 칸마다 오류를 잇는다', async () => {
        openDialog()
        clickButton(ko.auth.switchToSignUp)
        await submit()

        const name = screen.getByLabelText(ko.auth.nameLabel)
        await waitFor(() => expect(name.getAttribute('aria-describedby')).not.toBeNull())
        expect(document.getElementById(name.getAttribute('aria-describedby') ?? '')?.textContent).toBe(ko.auth.nameRequired)
        expect(respond).not.toHaveBeenCalled()
    })

    test('닫았다 열면 로그인부터 보인다', async () => {
        openDialog()
        clickButton(ko.auth.switchToSignUp)
        expect(readTitle()).toBe(ko.auth.signUpTitle)

        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        clickButton(OPEN_LABEL)

        expect(readTitle()).toBe(ko.auth.signInTitle)
    })
})

describe('소셜 로그인', () => {
    const githubLabel = ko.auth.socialContinue.replace('{provider}', ko.auth.providerGithub)

    test('지금 쿼리를 두 주소에 남기고 실패 주소에만 표식을 붙인다', async () => {
        window.history.replaceState(null, '', '/board?page=3&error=access_denied&error_description=no&authError=social')
        respond.mockImplementation(async () => Response.json({ url: 'https://provider.example/authorize', redirect: false }))
        openDialog(['github', 'naver'])
        await act(async () => clickButton(githubLabel))

        expect(respond.mock.calls).toEqual([
            [
                '/api/auth/sign-in/social',
                { provider: 'github', callbackURL: `${origin}/board?page=3`, errorCallbackURL: `${origin}/board?page=3&authError=social` },
            ],
        ])
        expect(screen.getByRole('button', { name: ko.auth.submitSignIn })).toHaveProperty('disabled', true)
    })

    test('요청이 실패하면 버튼 아래에 알린다', async () => {
        respond.mockRejectedValue(new TypeError('Failed to fetch'))
        openDialog(['github'])
        await act(async () => clickButton(githubLabel))

        expect(await screen.findByText(ko.auth.errors.NETWORK_ERROR)).toBeTruthy()
    })

    test('제공자가 없으면 구분선까지 숨긴다', () => {
        openDialog()

        expect(screen.queryByRole('button', { name: githubLabel })).toBeNull()
        expect(screen.queryByText(ko.auth.socialDivider)).toBeNull()
    })
})

test('바깥 상태로 열고 닫는다', () => {
    const onOpenChange = mock()
    render(<AuthDialog open onOpenChange={onOpenChange} />)

    expect(screen.getByRole('link', { name: ko.auth.privacyLink }).getAttribute('href')).toBe('/privacy')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(screen.getByRole('dialog')).toBeTruthy()
})

test('로그인 안내의 버튼이 대화상자를 연다', () => {
    render(<SignInPrompt title={ko.board.signInTitle} description={ko.board.signInDescription} />)
    clickButton(ko.navigation.signIn)

    expect(readTitle()).toBe(ko.auth.signInTitle)
})
