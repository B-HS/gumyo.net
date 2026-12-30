import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }

const SIGN_IN_STARTED = { data: { url: 'https://provider.example/authorize' }, error: null }
const requestSocial = mock<(request: SocialRequest) => Promise<typeof SIGN_IN_STARTED>>()
const getHubSession = mock<() => Promise<{ user: { name: string; email: string } } | null>>()
const redirect = mock()

mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial }, signOut: mock() } }))
mock.module('@entities/auth/session.server', () => ({ getHubSession }))
mock.module('@shared/storage/i18n/get-storage-locale', () => ({ getStorageLocale: async () => 'ko' }))
mock.module('next/navigation', () => ({ ...navigation, redirect, useRouter: () => ({ refresh: mock() }) }))

const { StorageProviders } = await import('@shared/storage/providers/storage-providers.client')
const { default: LoginPage } = await import('@app/sites/storage/login/page')
const { default: RegisterPage } = await import('@app/sites/storage/register/page')

const renderPage = async (query: Record<string, string> = {}, locale: 'ko' | 'ja' | 'en' = 'ko') => {
    const page = await LoginPage({ searchParams: Promise.resolve(query) })
    render(<StorageProviders initialLocale={locale}>{page}</StorageProviders>)
}
const press = async (name: string) => {
    await act(async () => fireEvent.click(screen.getByRole('button', { name })))
}
const readBackHref = () => screen.getByRole('link', { name: '돌아가기' }).getAttribute('href')

beforeEach(() => {
    requestSocial.mockReset().mockImplementation(async () => SIGN_IN_STARTED)
    getHubSession.mockReset().mockImplementation(async () => null)
    redirect.mockReset()
    window.history.replaceState(null, '', '/login')
})

describe('비로그인', () => {
    test.each([
        [undefined, '/storage'],
        ['/storage?folder=folder-1', '/storage?folder=folder-1'],
        ['https://evil.example/', '/storage'],
        ['//evil.example/', '/storage'],
        ['/login?next=/login', '/storage'],
        ['/register', '/storage'],
    ])('next 가 %p 이면 로그인한 뒤 %s 로 간다', async (next, path) => {
        await renderPage(next === undefined ? {} : { next })
        expect(readBackHref()).toBe('/')

        await press('GitHub로 계속하기')

        expect(requestSocial.mock.calls[0][0]).toMatchObject({ provider: 'github', callbackURL: `${window.location.origin}${path}` })
    })

    test('실패하고 돌아오면 이유를 보이고 실패한 제공자로 다시 시도한다', async () => {
        await renderPage({ error: 'access_denied', provider: 'google', next: '/mypage' })
        expect(screen.getByRole('alert').textContent).toContain('로그인을 취소했습니다.')

        await press('다시 시도')

        const [{ provider, callbackURL, errorCallbackURL }] = requestSocial.mock.calls[0]
        expect([provider, callbackURL]).toEqual(['google', `${window.location.origin}/mypage`])
        expect(Object.fromEntries(new URL(errorCallbackURL).searchParams)).toEqual({ next: '/mypage', provider: 'google' })
    })

    test('쓰지 않는 제공자면 실패만 알리고 다시 시도를 두지 않는다', async () => {
        await renderPage({ error: 'access_denied', provider: 'naver' })
        expect(screen.getByRole('alert').textContent).toContain('로그인하지 못했습니다')
        expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull()
    })

    test.each([
        ['ko', '로그인', 'Google로 계속하기'],
        ['ja', 'ログイン', 'Googleで続ける'],
        ['en', 'Sign in', 'Continue with Google'],
    ] as const)('%s 문구와 여섯 가지 기능을 보인다', async (locale, title, button) => {
        await renderPage({}, locale)

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title)
        expect(screen.getByRole('button', { name: button })).toBeDefined()
        expect(screen.getAllByRole('listitem')).toHaveLength(6)
    })
})

test('로그인한 채로 열면 이름, 원래 주소로 돌아가기, 로그아웃이 보인다', async () => {
    getHubSession.mockImplementation(async () => ({ user: { name: '홍길동', email: 'hong@example.com' } }))
    await renderPage({ next: '/mypage' })

    expect(screen.getByRole('alert').textContent).toStartWith('홍길동 계정으로 로그인되어 있습니다')
    expect(readBackHref()).toBe('/mypage')
    expect(screen.getByRole('button', { name: '로그아웃' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'GitHub로 계속하기' })).toBeNull()
})

test('/register 는 로그인 화면으로 보낸다', () => {
    RegisterPage()

    expect(redirect).toHaveBeenCalledWith('/login')
})
