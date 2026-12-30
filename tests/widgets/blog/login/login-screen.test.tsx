import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { POST } from '@tests/support/post-fixture'
import type { LoginScreenProps } from '@widgets/blog/login/login-screen'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }

const SIGN_IN_STARTED = { data: { url: 'https://provider.example/authorize' }, error: null }
const requestSocial = mock<(request: SocialRequest) => Promise<typeof SIGN_IN_STARTED>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial }, signOut: mock() } }))
mock.module('next/navigation', () => ({ useRouter: () => ({ refresh: mock() }) }))

const { LoginScreen } = await import('@widgets/blog/login/login-screen')

const NEXT_PATH = '/article/1'
const STATS = { postCount: 1234, logCount: 5, topicCount: 2 }

const renderScreen = (props: Partial<LoginScreenProps> = {}) =>
    render(
        <QueryClientProvider client={new QueryClient()}>
            <LoginScreen user={null} nextPath={NEXT_PATH} errorMessage={null} tagline='한 줄 소개' stats={STATS} recentPosts={[POST]} {...props} />
        </QueryClientProvider>,
    )

beforeEach(() => {
    requestSocial.mockReset()
    requestSocial.mockResolvedValue(SIGN_IN_STARTED)
    window.history.replaceState(null, '', '/login')
})

test('최근 글, 개수, 소개를 로그인 단추와 함께 보인다', () => {
    renderScreen()

    const recent = within(screen.getByRole('region', { name: '최근 글' }))
    expect(recent.getByRole('link', { name: POST.title }).getAttribute('href')).toBe('/article/7')
    expect(recent.getByRole('link', { name: '글 전체' }).getAttribute('href')).toBe('/article')
    expect(screen.getByText('POSTS').closest('div')?.textContent).toBe('POSTS1,234편')
    expect(screen.getByText('한 줄 소개')).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual(['로그인'])
    expect(screen.getByRole('button', { name: 'GitHub로 계속하기' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
})

test('공개된 글이 없으면 빈 안내를 보인다', () => {
    renderScreen({ recentPosts: [] })

    expect(screen.getByText('아직 공개된 글이 없습니다')).toBeTruthy()
})

test('실패하고 돌아오면 이유를 보이고 GitHub로 다시 시도한다', async () => {
    renderScreen({ errorMessage: '로그인을 취소했습니다.' })

    expect(screen.getByRole('alert').textContent).toContain('로그인을 취소했습니다.')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))

    const [request] = requestSocial.mock.calls[0] ?? []
    expect(request?.provider).toBe('github')
    expect(request && new URL(request.callbackURL, window.location.origin).pathname).toBe(NEXT_PATH)
})

test('이미 로그인했으면 계정과 돌아가기, 로그아웃을 보인다', () => {
    renderScreen({ user: { name: '김하늘' } })

    expect(screen.getByRole('alert').textContent).toContain('김하늘 계정으로 로그인되어 있습니다')
    expect(screen.getByRole('link', { name: '돌아가기' }).getAttribute('href')).toBe(NEXT_PATH)
    expect(screen.getByRole('button', { name: '로그아웃' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'GitHub로 계속하기' })).toBeNull()
})
