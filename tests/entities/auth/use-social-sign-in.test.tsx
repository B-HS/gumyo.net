import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { createLoginHref } from '@shared/lib/login-path'
import { createTestAuthClient, createTestUsernameAuthClient } from '@tests/support/create-test-auth-client'

const HOME_PATH = '/'
const { origin } = window.location

const respond = mock<(path: string, body: unknown) => Promise<Response>>()
const client = createTestAuthClient(respond)

const renderSignIn = (options: Partial<Parameters<typeof useSocialSignIn>[0]> = {}) =>
    renderHook(() => useSocialSignIn({ client, getCallbackPath: () => '/calendar', getErrorPath: () => createLoginHref('/calendar'), ...options }))
        .result

const showPage = (persisted: boolean) => act(() => window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted })))

beforeEach(() => {
    respond.mockReset()
    respond.mockImplementation(async () => Response.json({ url: 'https://provider.example/authorize', redirect: false }))
})

afterEach(() => window.history.replaceState(null, '', HOME_PATH))

describe('요청', () => {
    test('돌아올 주소와 실패 주소를 지금 도메인의 절대 주소로 보낸다', async () => {
        const result = renderSignIn()

        await act(() => result.current.signIn('google'))

        expect(respond.mock.calls).toEqual([
            [
                '/api/auth/sign-in/social',
                { provider: 'google', callbackURL: `${origin}/calendar`, errorCallbackURL: `${origin}/login?next=%2Fcalendar` },
            ],
        ])
    })

    test('버튼을 누른 순간의 주소를 쓴다', async () => {
        const result = renderSignIn({
            getCallbackPath: () => `${window.location.pathname}${window.location.search}`,
            getErrorPath: () => window.location.pathname,
        })
        window.history.replaceState(null, '', '/checker?level=12')

        await act(() => result.current.signIn('naver'))

        expect(respond.mock.lastCall?.[1]).toEqual({
            provider: 'naver',
            callbackURL: `${origin}/checker?level=12`,
            errorCallbackURL: `${origin}/checker`,
        })
    })

    test('다른 도메인으로 돌아가는 주소는 보내지 않는다', async () => {
        const result = renderSignIn({ getCallbackPath: () => '//evil.example/a' })

        await act(() => result.current.signIn('github'))

        expect(respond.mock.lastCall?.[1]).toMatchObject({ callbackURL: origin })
    })

    test('사용자명 플러그인을 쓰는 클라이언트도 받는다', async () => {
        const result = renderSignIn({ client: createTestUsernameAuthClient(respond) })

        await act(() => result.current.signIn('naver'))

        expect(respond.mock.lastCall?.[1]).toMatchObject({ provider: 'naver' })
    })
})

describe('대기 상태', () => {
    test('누른 뒤 제공자 화면으로 넘어갈 때까지 유지한다', async () => {
        const request = Promise.withResolvers<Response>()
        respond.mockReturnValue(request.promise)
        const result = renderSignIn()
        expect(result.current.pendingProvider).toBeNull()

        act(() => void result.current.signIn('github'))
        expect(result.current.pendingProvider).toBe('github')

        await act(async () => request.resolve(Response.json({ url: 'https://provider.example/authorize', redirect: false })))
        await act(() => Bun.sleep(0))
        expect(result.current).toMatchObject({ pendingProvider: 'github', failure: null })
    })

    test('제공자 화면에서 뒤로 돌아오면 다시 누를 수 있다', async () => {
        const result = renderSignIn()
        await act(() => result.current.signIn('github'))

        showPage(false)
        expect(result.current.pendingProvider).toBe('github')

        showPage(true)
        expect(result.current.pendingProvider).toBeNull()
    })
})

describe('실패', () => {
    test('서버가 거절하면 코드와 상태를 주고 다시 누를 수 있다', async () => {
        respond.mockImplementation(async () => Response.json({ code: 'INVALID_CALLBACK_URL', message: 'Invalid callbackURL' }, { status: 403 }))
        const result = renderSignIn()

        await act(() => result.current.signIn('github'))

        expect(result.current).toMatchObject({
            pendingProvider: null,
            failure: { kind: 'response', code: 'INVALID_CALLBACK_URL', status: 403 },
        })
    })

    test('코드가 없는 응답은 상태만 준다', async () => {
        respond.mockImplementation(async () => new Response(null, { status: 429 }))
        const result = renderSignIn()

        await act(() => result.current.signIn('github'))

        expect(result.current.failure).toEqual({ kind: 'response', code: undefined, status: 429 })
    })

    test('기다릴 시간이 오면 함께 준다', async () => {
        respond.mockImplementation(async () => new Response(null, { status: 429, headers: { 'Retry-After': '37' } }))
        const result = renderSignIn()

        await act(() => result.current.signIn('github'))

        expect(result.current.failure).toMatchObject({ status: 429, details: { retryAfterSeconds: 37 } })
    })

    test.each([
        ['깨진 JSON', () => new Response('{oops', { headers: { 'Content-Type': 'application/json' } })],
        ['주소가 없는 답', () => Response.json({})],
        ['빈 답', () => new Response(null)],
    ])('200 이어도 %s 이면 실패로 알린다', async (_name, answer) => {
        respond.mockImplementation(async () => answer())
        const result = renderSignIn()

        await act(() => result.current.signIn('github'))

        expect(result.current).toMatchObject({ pendingProvider: null, failure: { kind: 'response', code: 'INVALID_RESPONSE', status: 500 } })
    })

    test('연결이 끊기면 거절과 구분한다', async () => {
        respond.mockRejectedValue(new TypeError('Failed to fetch'))
        const result = renderSignIn()

        await act(() => result.current.signIn('github'))

        expect(result.current).toMatchObject({ pendingProvider: null, failure: { kind: 'network' } })
    })

    test('다시 누르면 이전 실패를 지운다', async () => {
        respond.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        const result = renderSignIn()
        await act(() => result.current.signIn('github'))

        await act(() => result.current.signIn('github'))

        expect(result.current).toMatchObject({ pendingProvider: 'github', failure: null })
    })
})
