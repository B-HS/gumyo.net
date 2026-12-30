import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'

type Session = { user: { id: string; name: string; email: string; role: string } } | null

const getHubSession = mock<() => Promise<Session>>()
const throwNavigation = (kind: string) => (target?: string) => {
    throw new Error([kind, target].filter(Boolean).join(' '))
}

mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: mock() }, signOut: mock() } }))
mock.module('@entities/auth/session.server', () => ({ getHubSession, readHubSession: getHubSession }))
mock.module('@widgets/memo/memo-app/memo-app.client', () => ({ MemoApp: ({ user }: { user: { name: string } }) => <p>{`${user.name}의 메모`}</p> }))
mock.module('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ refresh: mock() }),
    redirect: throwNavigation('redirect'),
    notFound: throwNavigation('not-found'),
}))
mockNextIntl(memoKo)

const { default: AppPage } = await import('@app/sites/memo/app/[[...path]]/page')
const { default: HomePage } = await import('@app/sites/memo/page')
const { default: LoginPage } = await import('@app/sites/memo/login/page')

const createSession = (role: string) => ({ user: { id: '1', name: '김하늘', email: 'sky@example.com', role } })
const QueryWrapper = createQueryWrapper(new QueryClient())
const renderPage = (page: React.ReactNode) =>
    render(
        <QueryWrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>{page}</TooltipProvider>
            </SetLocaleContext>
        </QueryWrapper>,
    )
const openApp = (path: string[] | undefined, query: Record<string, string> = {}) =>
    AppPage({ params: Promise.resolve({ path }), searchParams: Promise.resolve(query) })

beforeEach(() => {
    getHubSession.mockReset().mockResolvedValue(null)
})

test('첫 화면은 앱으로 보낸다', () => {
    expect(() => HomePage()).toThrow('redirect /app')
})

describe('앱의 주소', () => {
    test('로그인하지 않았으면 보던 주소를 들고 로그인으로 보낸다', () => {
        expect(openApp(['p', '1'], { in: 'all' })).rejects.toThrow('redirect /login?next=%2Fapp%2Fp%2F1%3Fin%3Dall')
    })

    test('앱에 없는 주소는 404 다', () => {
        expect(openApp(['nowhere'])).rejects.toThrow('not-found')
        expect(openApp(['settings', 'nowhere'])).rejects.toThrow('not-found')
    })

    test('관리자에게만 메모를 연다', async () => {
        getHubSession.mockResolvedValue(createSession('admin'))
        renderPage(await openApp(undefined))
        expect(screen.getByText('김하늘의 메모')).toBeDefined()
    })

    test('다른 사람에게는 준비 중이라고 알린다', async () => {
        getHubSession.mockResolvedValue(createSession('user'))
        renderPage(await openApp(undefined))

        expect(screen.getByRole('heading', { name: '메모는 준비 중입니다' })).toBeDefined()
        expect(screen.getByRole('link', { name: '계정 바꾸기' }).getAttribute('href')).toBe('/login')
    })
})

test('로그인 화면은 GitHub 와 Google 을 두고, 로그인해야 보이는 곳으로 돌아가는 링크는 두지 않는다', async () => {
    renderPage(await LoginPage({ searchParams: Promise.resolve({ next: '/app/f/work' }) }))

    expect(screen.getByRole('heading', { name: '메모에 로그인' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'GitHub로 계속하기' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Google로 계속하기' })).toBeDefined()
    expect(screen.queryByRole('link', { name: '돌아가기' })).toBeNull()
})
