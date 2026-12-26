import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }
type Session = { user: { id: string; name: string; email: string } } | null

const getHubSession = mock<() => Promise<Session>>()
const SIGN_IN_STARTED = { data: { url: 'https://provider.example/authorize' }, error: null }
const requestSocial = mock<(request: SocialRequest) => Promise<typeof SIGN_IN_STARTED>>()

mock.module('@entities/auth/session.server', () => ({ getHubSession }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { getSession: async () => ({ data: null, error: null }), signIn: { social: requestSocial }, signOut: mock() },
}))
mock.module('next/navigation', () => ({ useRouter: () => ({ replace: mock(), refresh: mock() }), usePathname: () => '/login' }))

const { default: LoginPage, metadata } = await import('@app/sites/calendar/login/page')

notifyManager.setScheduler(queueMicrotask)

const SESSION = { user: { id: 'user-1', name: '김하늘', email: 'sky@example.com' } }

const renderPage = async (query: Record<string, string | string[]> = {}) => {
    const page = await LoginPage({ searchParams: Promise.resolve(query) })
    await act(async () => render(<TooltipProvider>{page}</TooltipProvider>, { wrapper: createQueryWrapper(new QueryClient()) }))
}
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const readBackHref = () => screen.getByRole('link', { name: '돌아가기' }).getAttribute('href')
const readCallbackUrl = () => requestSocial.mock.lastCall?.[0].callbackURL

beforeEach(() => {
    getHubSession.mockReset()
    getHubSession.mockResolvedValue(null)
    requestSocial.mockReset()
    requestSocial.mockResolvedValue(SIGN_IN_STARTED)
    window.history.replaceState(null, '', '/login')
})

test('검색에 나오지 않고 자기 주소와 공유 그림을 적는다', () => {
    expect(metadata.title).toBe('로그인')
    expect(metadata.robots).toEqual({ index: false, follow: false })
    expect(new URL(metadata.alternates.canonical).pathname).toBe('/login')
    expect(metadata.openGraph).toMatchObject({ images: [{ url: '/og' }] })
})

describe('비로그인', () => {
    test('두 제공자와 주요 기능을 보이고 돌아가기는 홈이다', async () => {
        await renderPage()

        expect(screen.getByRole('button', { name: 'GitHub로 계속하기' })).toBeTruthy()
        expect(screen.getByRole('button', { name: 'Google로 계속하기' })).toBeTruthy()
        expect(screen.getByText('CalDAV 지원')).toBeTruthy()
        expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual(['로그인'])
        expect(readBackHref()).toBe('/')
        expect(screen.queryByRole('alert')).toBeNull()
    })

    test.each([
        [undefined, '/calendar'],
        ['/about?from=login', '/about?from=login'],
        ['https://evil.example/calendar', '/calendar'],
        ['//evil.example', '/calendar'],
        ['/\\evil.example', '/calendar'],
        ['/login', '/calendar'],
    ])('next 가 %p 이면 로그인한 뒤 %p 로 간다', async (next, expected) => {
        await renderPage(next === undefined ? {} : { next })
        await press('GitHub로 계속하기')

        expect(readCallbackUrl()).toBe(`${window.location.origin}${expected}`)
    })

    test.each([
        ['access_denied', '로그인을 취소했습니다.'],
        ['account_not_linked', '같은 이메일로 만든 다른 계정이 있습니다. 처음 쓴 방법으로 로그인하세요.'],
        ['email_not_found', '이메일을 확인할 수 없는 계정입니다.'],
        ['oauth_provider_not_found', '다시 시도하세요.'],
        ['<b>unknown</b>', '다시 시도하세요.'],
    ])('실패 코드 %p 의 이유를 보인다', async (error, message) => {
        await renderPage({ error })

        const alert = screen.getByRole('alert').textContent
        expect(alert).toContain(message)
        expect(alert).not.toContain(error)
    })

    test('실패한 제공자로 다시 시도한다', async () => {
        await renderPage({ error: 'access_denied', provider: 'google', next: '/calendar' })
        await press('다시 시도')
        expect(requestSocial.mock.lastCall?.[0].provider).toBe('google')
    })

    test('이 사이트에 없는 제공자면 다시 시도 버튼이 없다', async () => {
        await renderPage({ error: 'access_denied', provider: 'naver' })
        expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull()
    })
})

test('이미 로그인했으면 이름을 알리고 돌아가기가 next 로 간다', async () => {
    getHubSession.mockResolvedValue(SESSION)
    await renderPage({ next: '/calendar' })

    expect(screen.getByRole('alert').textContent).toContain('김하늘 님으로 로그인되어 있습니다')
    expect(readBackHref()).toBe('/calendar')
    expect(screen.queryByRole('button', { name: 'GitHub로 계속하기' })).toBeNull()
})
