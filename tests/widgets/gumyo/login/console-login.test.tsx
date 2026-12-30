import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ConsoleSection } from '@shared/gumyo/constants/site'

type Session = { user: { id: string; name: string; email: string }; permissions: Record<string, string[]> }
type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }

const getHubSession = mock<() => Promise<Session | null>>()
const SIGN_IN_STARTED = { data: { url: 'https://provider.example/authorize' }, error: null }
const requestSocial = mock<(request: SocialRequest) => Promise<typeof SIGN_IN_STARTED>>(async () => SIGN_IN_STARTED)
const redirect = mock((path: string) => {
    throw new Error(`REDIRECT ${path}`)
})

mock.module('@entities/auth/session.server', () => ({ getHubSession }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial }, signOut: mock() } }))
mock.module('next/navigation', () => ({ redirect, useRouter: () => ({ refresh: mock() }) }))

const { ConsoleLogin } = await import('@widgets/gumyo/login/console-login')

const EMAIL = 'hong@example.com'
const FORBIDDEN = '이 계정에는 관리 권한이 없습니다.'
const EXPIRED = '로그인 요청이 만료됐습니다. 다시 시도하세요.'
const NOT_LINKED = '이미 다른 방법으로 가입한 이메일입니다. 처음 쓴 방법으로 로그인하세요.'

const createSession = (permissions: Session['permissions'] = {}) => ({ user: { id: 'user-1', name: '홍길동', email: EMAIL }, permissions })

const open = (section: ConsoleSection, query: Record<string, string | string[]> = {}) =>
    ConsoleLogin({ section, searchParams: Promise.resolve(query) })

const show = async (section: ConsoleSection, query?: Record<string, string | string[]>) =>
    render(<QueryClientProvider client={new QueryClient()}>{await open(section, query)}</QueryClientProvider>)

const getLinkPath = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

beforeEach(() => {
    requestSocial.mockClear()
    getHubSession.mockReset()
    getHubSession.mockResolvedValue(null)
})

describe('비로그인', () => {
    test('Google, GitHub 순서의 버튼과 정책 링크를 보인다', async () => {
        await show('admin')

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('관리 화면 로그인')
        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Google로 계속하기', 'GitHub로 계속하기'])
        expect(getLinkPath('개인정보처리방침과 이용약관')).toBe('/policy')
    })

    test('돌아올 주소를 지키고 실패하면 이 화면으로 돌아온다', async () => {
        await show('admin', { next: '/admin/users?page=2' })
        fireEvent.click(screen.getByRole('button', { name: 'GitHub로 계속하기' }))
        await waitFor(() => expect(requestSocial).toHaveBeenCalledTimes(1))

        const request = requestSocial.mock.lastCall?.[0]
        const errorUrl = new URL(request?.errorCallbackURL ?? '')
        expect(request?.callbackURL).toBe(`${window.location.origin}/admin/users?page=2`)
        expect(errorUrl.searchParams.get('next')).toBe('/admin/users?page=2')
        expect(errorUrl.searchParams.get('provider')).toBe('github')
    })

    test.each([
        ['access_denied', '로그인을 취소했습니다.'],
        ['BANNED_USER', '이용이 정지된 계정입니다.'],
        ['account_not_linked', NOT_LINKED],
        ['unable_to_link_account', NOT_LINKED],
        ['state_not_found', EXPIRED],
        ['state_mismatch', EXPIRED],
        ['no_code', EXPIRED],
        ['invalid_code', EXPIRED],
        ['email_not_found', '이메일을 확인할 수 없는 계정입니다.'],
        ['<img src=x>', '잠시 뒤 다시 시도하세요.'],
    ])('%s 의 이유를 문장으로 보인다', async (error, message) => {
        await show('manage', { error, error_description: '주소에서 온 글자' })

        expect(screen.getByRole('alert').textContent).toBe(`로그인하지 못했습니다${message}`)
        expect(document.body.textContent).not.toContain(error)
        expect(document.body.textContent).not.toContain('주소에서 온 글자')
    })
})

describe('이미 로그인한 사람', () => {
    test.each([
        ['admin', '/admin/users?page=2', '/admin/users?page=2'],
        ['admin', '//evil.example', '/admin'],
        ['admin', '/admin@evil', '/admin'],
        ['admin', '/administrator', '/admin'],
        ['admin', '/manage/api-tokens', '/admin'],
        ['admin', '/admin/login?next=/admin', '/admin'],
        ['manage', '/manage/api-tokens', '/manage/api-tokens'],
        ['manage', '/manage/login', '/manage'],
    ] as const)('%s 에서 %s 는 %s 로 간다', async (section, next, expected) => {
        getHubSession.mockResolvedValue(createSession({ dashboard: ['read'] }))

        await expect(open(section, { next })).rejects.toThrow(new Error(`REDIRECT ${expected}`))
    })

    test('관리 권한이 없으면 옮기지 않고 이메일과 이유, 로그아웃을 보인다', async () => {
        getHubSession.mockResolvedValue(createSession({ post: ['read'] }))
        await show('admin', { next: '/admin/users' })

        expect(screen.getByText(`${EMAIL} 계정으로 로그인되어 있습니다`)).toBeTruthy()
        expect(screen.getByText(FORBIDDEN)).toBeTruthy()
        expect(screen.getByRole('button', { name: '로그아웃' })).toBeTruthy()
        expect(getLinkPath('내 화면으로')).toBe('/manage')
    })

    test('내 화면은 역할을 보지 않는다', async () => {
        getHubSession.mockResolvedValue(createSession())

        await expect(open('manage')).rejects.toThrow(new Error('REDIRECT /manage'))
    })

    test('실패하고 돌아왔으면 옮기지 않고 이유를 먼저 보인다', async () => {
        getHubSession.mockResolvedValue(createSession())
        await show('manage', { error: 'access_denied', next: '/manage/connections/ai' })

        expect(screen.getByText('로그인을 취소했습니다.')).toBeTruthy()
        expect(screen.queryByText(FORBIDDEN)).toBeNull()
        expect(getLinkPath('내 화면으로')).toBe('/manage/connections/ai')
    })
})
