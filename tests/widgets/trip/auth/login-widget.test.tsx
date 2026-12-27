import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import type { LoginWidgetProps } from '@widgets/trip/auth/login-widget'

type Session = { user: { id: string; hasProfile: boolean; hasAgreed: boolean } } | null

const { consent, errors, login: labels, welcome } = ko.auth
const ORIGIN = window.location.origin

const getServerSession = mock<() => Promise<Session>>()
const redirectToLogin = mock(async () => {
    throw new Error('login')
})

mockNextIntl(ko)
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ push: mock(), refresh: mock() }),
    redirect: (href: string) => {
        throw new Error(`redirect ${href}`)
    },
}))
mock.module('@entities/trip/auth/session.server', () => ({ getServerSession, redirectToLogin, redirectBannedToLogin: mock() }))
mock.module('@entities/auth/session.server', () => ({ readHubSession: async () => null }))
mock.module('@entities/trip/trip/trip.server', () => ({ acceptInvites: async () => {} }))
mock.module('@widgets/trip/auth/welcome-widget', () => ({ WelcomeWidget: ({ nextPath }: { nextPath: string }) => <p>{`next ${nextPath}`}</p> }))
mock.module('@widgets/trip/auth/consent-widget', () => ({ ConsentWidget: ({ nextPath }: { nextPath: string }) => <p>{`agree ${nextPath}`}</p> }))

const { LoginWidget } = await import('@widgets/trip/auth/login-widget')
const { default: LoginPage } = await import('@app/sites/trip/[locale]/(public)/login/page')
const { default: WelcomePage } = await import('@app/sites/trip/[locale]/(public)/welcome/page')

const createPageProps = (query: Record<string, string> = {}) => ({
    params: Promise.resolve({ locale: 'ko' }),
    searchParams: Promise.resolve(query),
})

const renderWidget = (props: Partial<LoginWidgetProps> = {}) => render(<LoginWidget nextPath='/welcome' returnedErrorCode={null} {...props} />)

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

const assign = mock<(url: string | URL) => void>()

beforeEach(() => {
    assign.mockReset()
    spyOn(window.location, 'assign').mockImplementation(assign)
    getServerSession.mockReset()
    getServerSession.mockImplementation(async () => null)
})

afterEach(() => {
    mock.restore()
})

describe('로그인', () => {
    test.each([
        ['github', labels.social.github],
        ['google', labels.social.google],
    ])('%s 의 시작 주소를 확인한 뒤 연다', async (provider, name) => {
        const path = `/api/auth/start?provider=${provider}&next=%2Fwelcome%3Fnext%3D%252Ftrips`
        const calls = stubHub(() => createDataResponse(null))
        renderWidget({ nextPath: '/welcome?next=%2Ftrips' })
        press(name)

        await waitFor(() => expect(assign.mock.calls).toEqual([[path]]))
        expect(calls).toMatchObject([{ path, init: { redirect: 'manual', cache: 'no-store' } }])
        expect(screen.getAllByRole('button').every((button) => button.hasAttribute('disabled') || button.getAttribute('aria-busy') === 'true')).toBe(
            true,
        )
    })

    test.each([
        [429, errors.RATE_LIMITED],
        [503, errors.SERVICE_UNAVAILABLE],
    ])('hub 가 %d 를 답하면 이유를 알리고 옮겨 가지 않는다', async (status, message) => {
        stubHub(() => createErrorResponse(status, 'ERROR', 'error.internal'))
        renderWidget()
        press(labels.social.github)

        expect((await screen.findByRole('alert')).textContent).toBe(`${labels.failedTitle}${message}`)
        expect(assign).not.toHaveBeenCalled()
    })

    test('연결하지 못하면 앞의 이유 대신 알린다', async () => {
        stubHub(() => Promise.reject(new TypeError('failed')))
        renderWidget({ returnedErrorCode: 'access_denied' })
        expect(screen.getByRole('alert').textContent).toContain(errors.SOCIAL_CANCELLED)
        press(labels.social.google)

        await waitFor(() => expect(screen.getByRole('alert').textContent).toContain(errors.NETWORK_ERROR))
    })

    test.each([
        ['account_not_linked', errors.SOCIAL_ACCOUNT_NOT_LINKED],
        ['cookies_blocked', errors.COOKIES_BLOCKED],
        ['state_mismatch', errors.COOKIES_BLOCKED],
        ['BANNED_USER', errors.BANNED_USER],
        ['too_many_requests', errors.RATE_LIMITED],
        ['internal_error', errors.SERVICE_UNAVAILABLE],
        ['provider_not_found', errors.SOCIAL_ERROR],
    ])('%s 로 돌아오면 이유를 알린다', (returnedErrorCode, message) => {
        renderWidget({ returnedErrorCode })

        expect(screen.getByRole('alert').textContent).toBe(`${labels.failedTitle}${message}`)
    })
})

describe('로그인 page', () => {
    test('쿠키가 만료돼 세션이 없으면 GitHub 와 Google 버튼만 나온다', async () => {
        render(await LoginPage(createPageProps()))

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(labels.cardTitle)
        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([labels.social.github, labels.social.google])
        expect(screen.queryByRole('textbox')).toBeNull()
    })

    test('세션이 있으면 홈으로, 프로필이 없으면 처음 온 사람의 화면으로 보낸다', async () => {
        getServerSession.mockImplementation(async () => ({ user: { id: 'user-1', hasProfile: true, hasAgreed: true } }))
        await expect(LoginPage(createPageProps({ next: '/trips' }))).rejects.toThrow(/redirect \/$/)

        getServerSession.mockImplementation(async () => ({ user: { id: 'user-1', hasProfile: false, hasAgreed: false } }))
        await expect(LoginPage(createPageProps({ next: '/trips' }))).rejects.toThrow('redirect /welcome?next=%2Ftrips')
    })

    test.each([
        ['/en/explore?page=2', '/welcome?next=%2Fen%2Fexplore%3Fpage%3D2'],
        ['/en/welcome?next=%2Fen%2Ftrips', '/en/welcome?next=%2Fen%2Ftrips'],
        ['https://evil.example/a', '/welcome'],
        ['//evil.example/a', '/welcome'],
        ['/en/login?next=/a', '/welcome'],
    ])('next 가 %s 이면 로그인이 %s 에서 끝난다', async (next, expected) => {
        stubHub(() => createDataResponse(null))
        render(await LoginPage(createPageProps({ next })))
        press(labels.social.github)

        await waitFor(() => expect(assign).toHaveBeenCalled())
        expect(new URL(String(assign.mock.lastCall?.[0]), ORIGIN).searchParams.get('next')).toBe(expected)
    })
})

describe('처음 온 사람의 page', () => {
    test('로그인하지 않았으면 로그인 화면으로 보낸다', async () => {
        await expect(WelcomePage(createPageProps())).rejects.toThrow('login')
    })

    test('프로필이 있으면 묻지 않고 가려던 화면으로 보낸다', async () => {
        getServerSession.mockImplementation(async () => ({ user: { id: 'user-1', hasProfile: true, hasAgreed: true } }))

        await expect(WelcomePage(createPageProps({ next: '/en/trips/1?day=2' }))).rejects.toThrow('redirect /en/trips/1?day=2')
        await expect(WelcomePage(createPageProps({ next: '//evil.example' }))).rejects.toThrow(/redirect \/$/)
        await expect(WelcomePage(createPageProps({ next: '/ja/welcome?next=/a' }))).rejects.toThrow(/redirect \/$/)
    })

    test('프로필이 있어도 바뀐 약관에 동의하지 않았으면 다시 묻는다', async () => {
        getServerSession.mockImplementation(async () => ({ user: { id: 'user-1', hasProfile: true, hasAgreed: false } }))
        render(await WelcomePage(createPageProps({ next: '/trips/1' })))

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(consent.cardTitle)
        expect(screen.getByText('agree /trips/1')).toBeTruthy()
    })

    test('프로필이 없으면 폼과 둘러보기 링크가 나온다', async () => {
        getServerSession.mockImplementation(async () => ({ user: { id: 'user-1', hasProfile: false, hasAgreed: false } }))
        render(await WelcomePage(createPageProps({ next: '/trips/1' })))

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(welcome.cardTitle)
        expect(screen.getByText('next /trips/1')).toBeTruthy()
        expect(screen.getByRole('link', { name: welcome.homeLink }).getAttribute('href')).toBe('/')
    })
})
