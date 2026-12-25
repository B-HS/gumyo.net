import { beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }

const requestSocial = mock<(request: SocialRequest) => Promise<{ error: { code?: string; status: number } | null }>>()
mock.module('@shared/ui/fonts', () => ({ monoFont: { variable: 'font-mono-variable' } }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial } } }))

const { default: LoginPage } = await import('@app/sites/rirekisyo/login/page')
const { metadata } = await import('@app/sites/rirekisyo/layout')

const renderPage = async (query: Record<string, string> = {}) => {
    const page = await LoginPage({ params: Promise.resolve({}), searchParams: Promise.resolve(query) })
    await act(async () => render(page))
}
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => {
    requestSocial.mockReset()
    requestSocial.mockResolvedValue({ error: null })
})

test('사이트 전체를 검색에서 뺀다', () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false })
    expect(metadata.title).toMatchObject({ default: '履歴書ジェネレーター' })
})

test.each([
    ['GitHubでログイン', 'github'],
    ['Googleでログイン', 'google'],
])('%s 은 어디에서 왔든 첫 화면으로 돌아온다', async (name, provider) => {
    await renderPage({ next: '/resume/3' })
    await press(name)

    const { origin } = window.location
    expect(requestSocial.mock.calls).toEqual([[{ provider, callbackURL: `${origin}/`, errorCallbackURL: `${origin}/login` }]])
})

test('실패하고 돌아오면 이유를 보인다', async () => {
    await renderPage({ error: 'access_denied' })
    expect(screen.getByRole('alert').textContent).toContain('ログインをキャンセルしました。')
})

test('요청이 실패하면 버튼을 다시 누를 수 있다', async () => {
    requestSocial.mockRejectedValue(new Error('offline'))
    await renderPage()
    expect(screen.queryByRole('alert')).toBeNull()
    await press('GitHubでログイン')

    expect(screen.getByRole('alert').textContent).toContain('サーバーに接続できませんでした。')
    expect(screen.getByRole('button', { name: 'GitHubでログイン' }).getAttribute('aria-busy')).toBeNull()
})
