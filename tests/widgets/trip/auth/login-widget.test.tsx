import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { QUERY_KEY } from '@shared/query/query-key'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestUsernameAuthClient } from '@tests/support/create-test-auth-client'
import { mockNextIntl } from '@tests/support/next-intl'
import type { LoginWidgetProps } from '@widgets/trip/auth/login-widget'

const SESSION = { user: { id: 'user-1' } }
const PASSWORD = 'sample-password'
const { errors, login: labels } = ko.auth

const router = { push: mock(), refresh: mock() }
const respond = mock<(path: string, body: unknown) => Promise<Response>>()
const getServerSession = mock<() => Promise<typeof SESSION | null>>()

mockNextIntl(ko)
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => router,
    redirect: (href: string) => {
        throw new Error(`redirect ${href}`)
    },
}))
mock.module('@entities/trip/auth/auth-client', () => ({ authClient: createTestUsernameAuthClient(respond) }))
mock.module('@entities/trip/auth/session.server', () => ({ getServerSession }))
mock.module('@shared/trip/server/env', () => ({ getEnv: () => ({ GITHUB_CLIENT_ID: 'id', GITHUB_CLIENT_SECRET: 'secret' }) }))

const { LoginWidget } = await import('@widgets/trip/auth/login-widget')
const { default: LoginPage } = await import('@app/sites/trip/[locale]/(public)/login/page')
const { default: SignupPage } = await import('@app/sites/trip/[locale]/(public)/signup/page')

const createPageProps = (query: Record<string, string> = {}) => ({
    params: Promise.resolve({ locale: 'ko' }),
    searchParams: Promise.resolve(query),
})

const renderWithQuery = (element: Parameters<typeof render>[0]) => {
    const queryClient = new QueryClient()
    render(element, { wrapper: createQueryWrapper(queryClient) })
    return queryClient
}

const renderWidget = (props: Partial<LoginWidgetProps> = {}) =>
    renderWithQuery(<LoginWidget nextPath='/' socialErrorCode={null} socialProviders={['github']} {...props} />)

const signIn = (identifier: string) => {
    fireEvent.change(screen.getByLabelText(labels.identifierLabel), { target: { value: identifier } })
    fireEvent.change(screen.getByLabelText(labels.passwordLabel), { target: { value: PASSWORD } })
    fireEvent.click(screen.getByRole('button', { name: labels.submit }))
}

beforeEach(() => {
    Object.values(router).forEach((method) => method.mockReset())
    respond.mockReset()
    respond.mockImplementation(async () => Response.json({ token: 'token', user: SESSION.user }))
    getServerSession.mockReset()
    getServerSession.mockImplementation(async () => null)
})

describe('로그인', () => {
    test.each([
        ['haneul@example.test', '/api/auth/sign-in/email', { email: 'haneul@example.test', password: PASSWORD }],
        [' haneul ', '/api/auth/sign-in/username', { username: 'haneul', password: PASSWORD }],
    ])('%s 로 로그인한다', async (identifier, path, body) => {
        renderWidget()
        signIn(identifier)

        await waitFor(() => expect(router.push).toHaveBeenCalled())
        expect(respond.mock.calls).toEqual([[path, body]])
    })

    test('언어가 붙은 주소로 그대로 돌아가고 비로그인일 때의 조회를 낡은 것으로 둔다', async () => {
        const queryClient = renderWidget({ nextPath: '/en/explore?page=2' })
        queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, null)
        signIn('haneul')

        await waitFor(() => expect(router.push.mock.calls).toEqual([['/en/explore?page=2']]))
        expect(router.refresh).toHaveBeenCalledTimes(1)
        expect(queryClient.getQueryState(QUERY_KEY.AUTH.SESSION)?.isInvalidated).toBe(true)
    })

    test.each([
        [401, 'INVALID_USERNAME_OR_PASSWORD', errors.INVALID_USERNAME_OR_PASSWORD],
        [429, undefined, errors.RATE_LIMITED],
    ])('%d 는 이유를 알리고 옮겨 가지 않는다', async (status, code, message) => {
        respond.mockImplementation(async () => Response.json({ code }, { status }))
        renderWidget()
        signIn('haneul')

        expect((await screen.findByRole('alert')).textContent).toBe(`${labels.failedTitle}${message}`)
        expect(router.push).not.toHaveBeenCalled()
    })

    test('빈 칸의 오류를 번역해 보인다', async () => {
        renderWidget()
        fireEvent.click(screen.getByRole('button', { name: labels.submit }))

        const alerts = (await screen.findAllByRole('alert')).map(({ textContent }) => textContent)
        expect(alerts).toEqual([ko.validation.identifierRequired, ko.validation.passwordTooShort])
    })
})

describe('소셜 로그인', () => {
    test('돌아올 주소와 실패 주소를 보낸다', async () => {
        respond.mockImplementation(async () => Response.json({ url: 'https://provider.example/authorize', redirect: false }))
        renderWidget({ nextPath: '/en/explore' })
        fireEvent.click(screen.getByRole('button', { name: labels.social.github }))

        const { origin } = window.location
        await waitFor(() =>
            expect(respond.mock.calls).toEqual([
                [
                    '/api/auth/sign-in/social',
                    { provider: 'github', callbackURL: `${origin}/en/explore`, errorCallbackURL: `${origin}/login?next=%2Fen%2Fexplore` },
                ],
            ]),
        )
    })

    test('소셜 버튼 앞에 약관 동의 문구와 두 문서의 링크를 둔다', () => {
        renderWidget()
        const links = screen.getAllByRole('link').filter((link) => ['/terms', '/privacy'].includes(link.getAttribute('href') ?? ''))
        const button = screen.getByRole('button', { name: labels.social.github })

        expect(links.map(({ textContent }) => textContent)).toEqual(['서비스 이용약관', '개인정보 처리방침'])
        expect(links[0]?.parentElement?.textContent).toContain('동의하고 만 14세 이상')
        expect(links.every((link) => link.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    })

    test('취소하고 돌아오면 이유를 알리고, 제공자가 없으면 구분선까지 숨긴다', () => {
        renderWidget({ socialErrorCode: 'access_denied', socialProviders: [] })

        expect(screen.getByRole('alert').textContent).toContain(errors.SOCIAL_CANCELLED)
        expect(screen.queryByText(labels.or)).toBeNull()
        expect(screen.queryByRole('link', { name: '서비스 이용약관' })).toBeNull()
    })
})

describe('로그인과 가입 page', () => {
    test('세션이 있으면 홈으로 보낸다', async () => {
        getServerSession.mockImplementation(async () => SESSION)

        await expect(LoginPage(createPageProps())).rejects.toThrow('redirect /')
        await expect(SignupPage()).rejects.toThrow('redirect /')
    })

    test('쿠키가 만료돼 세션이 없으면 화면이 나온다', async () => {
        renderWithQuery(await LoginPage(createPageProps()))

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(labels.cardTitle)
        expect(screen.getByRole('button', { name: labels.social.github })).toBeTruthy()
        expect(screen.queryByRole('button', { name: labels.social.naver })).toBeNull()
    })

    test.each(['https://evil.example/a', '//evil.example/a', '/en/login?next=/a'])('next 가 %s 이면 홈으로 간다', async (next) => {
        renderWithQuery(await LoginPage(createPageProps({ next })))
        signIn('haneul')

        await waitFor(() => expect(router.push.mock.calls).toEqual([['/']]))
    })
})
