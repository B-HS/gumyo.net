import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }
type RequestOptions = { onError: (context: { response: Response }) => void }
type SocialAnswer = { data: { url: string } | null; error: { code?: string; status: number } | null }

const requestSocial = mock<(request: SocialRequest, options: RequestOptions) => Promise<SocialAnswer>>()
mock.module('@shared/ui/fonts', () => ({ monoFont: { variable: 'font-mono-variable' } }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial }, signOut: mock() } }))
mock.module('@entities/auth/session.server', () => ({ getHubSession: async () => null }))
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh: mock() }) }))

const { default: LoginPage } = await import('@app/sites/rirekisyo/login/page')
const { metadata } = await import('@app/sites/rirekisyo/layout')

const renderPage = async (query: Record<string, string> = {}) => {
    const page = await LoginPage({ params: Promise.resolve({}), searchParams: Promise.resolve(query) })
    await act(async () => render(page, { wrapper: createQueryWrapper(new QueryClient()) }))
}
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => {
    window.history.replaceState(null, '', '/login')
    requestSocial.mockReset()
    requestSocial.mockResolvedValue({ data: { url: 'https://provider.example/authorize' }, error: null })
})

test('사이트 전체를 검색에서 뺀다', () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false })
    expect(metadata.title).toMatchObject({ default: '履歴書ジェネレーター' })
})

test.each([
    ['GitHubで続ける', 'github'],
    ['Googleで続ける', 'google'],
])('%s 은 어디에서 왔든 첫 화면으로 돌아온다', async (name, provider) => {
    await renderPage({ next: '/resume/3' })
    await press(name)

    const { origin } = window.location
    expect(requestSocial.mock.calls.map(([request]) => request)).toEqual([
        { provider, callbackURL: `${origin}/`, errorCallbackURL: `${origin}/login?next=%2F&provider=${provider}` },
    ])
})

test('실패하고 돌아오면 이유를 보인다', async () => {
    await renderPage({ error: 'access_denied' })
    expect(screen.getByRole('alert').textContent).toContain('ログインをキャンセルしました。')
})

test('요청이 실패하면 버튼을 다시 누를 수 있다', async () => {
    requestSocial.mockRejectedValue(new Error('offline'))
    await renderPage()
    expect(screen.queryByRole('alert')).toBeNull()
    await press('GitHubで続ける')

    expect(screen.getByRole('alert').textContent).toContain('サーバーに接続できませんでした。')
    expect(screen.getByRole('button', { name: 'GitHubで続ける' }).getAttribute('aria-busy')).toBeNull()
})

test.each([
    [429, 'リクエストが多すぎます。37 秒後にもう一度お試しください。'],
    [503, '現在ご利用いただけません。37 秒後にもう一度お試しください。'],
    [500, 'もう一度お試しください。'],
])('%p 로 거절되면 기다릴 시간을 아는 만큼 알린다', async (status, message) => {
    requestSocial.mockImplementation(async (_request, { onError }) => {
        onError({ response: new Response(null, { status, headers: { 'Retry-After': '37' } }) })
        return { data: null, error: { status } }
    })
    await renderPage()
    await press('GitHubで続ける')

    expect(screen.getByRole('alert').textContent).toContain(message)
})
