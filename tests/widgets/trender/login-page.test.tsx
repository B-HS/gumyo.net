import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }

const SIGN_IN_STARTED = { data: { url: 'https://provider.example/authorize' }, error: null }
const requestSocial = mock<(request: SocialRequest) => Promise<typeof SIGN_IN_STARTED>>()
const getHubSession = mock<() => Promise<{ user: { name: string } } | null>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial }, signOut: mock() } }))
mock.module('@entities/auth/session.server', () => ({ getHubSession }))
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh: mock() }) }))

const { default: LoginRoute } = await import('@app/sites/trender/login/page')

const renderRoute = async (query: Record<string, string | string[]> = {}) =>
    render(await LoginRoute({ params: Promise.resolve({}), searchParams: Promise.resolve(query) }), {
        wrapper: createQueryWrapper(new QueryClient()),
    })
const readBackHref = () => screen.getByRole('link', { name: '돌아가기' }).getAttribute('href')
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => {
    requestSocial.mockReset().mockResolvedValue(SIGN_IN_STARTED)
    getHubSession.mockReset().mockResolvedValue(null)
    window.history.replaceState(null, '', '/login')
})

describe('로그인 화면', () => {
    test('GitHub 버튼 하나로 보던 화면을 돌아올 주소로 보낸다', async () => {
        await renderRoute({ next: '/bookmarks' })

        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['GitHub로 계속하기'])
        expect(readBackHref()).toBe('/bookmarks')
        await press('GitHub로 계속하기')
        expect(requestSocial.mock.calls.map(([{ provider, callbackURL }]) => [provider, callbackURL])).toEqual([
            ['github', `${window.location.origin}/bookmarks`],
        ])
    })

    test.each(['https://evil.example/a', '//evil.example', '/\\evil.example', '/login?next=/login', undefined])(
        'next 가 %p 이면 홈으로 돌아간다',
        async (next) => {
            await renderRoute(next === undefined ? {} : { next })
            expect(readBackHref()).toBe('/')
        },
    )

    test('실패하고 돌아오면 알리고 다시 시도할 수 있다', async () => {
        await renderRoute({ next: '/bookmarks', error: 'access_denied' })

        expect(screen.getByRole('alert').textContent).toContain('로그인하지 못했습니다')
        await press('다시 시도')
        const [[{ callbackURL, errorCallbackURL }]] = requestSocial.mock.calls
        expect(callbackURL).toBe(`${window.location.origin}/bookmarks`)
        expect(new URL(errorCallbackURL).searchParams.get('next')).toBe('/bookmarks')
    })

    test('이미 로그인했으면 이름과 돌아가기, 로그아웃을 보인다', async () => {
        getHubSession.mockResolvedValue({ user: { name: '김하늘' } })
        await renderRoute({ next: '/article/1' })

        expect(screen.getByText('김하늘 계정으로 로그인되어 있습니다')).toBeDefined()
        expect(readBackHref()).toBe('/article/1')
        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['로그아웃'])
    })
})
