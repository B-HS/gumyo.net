import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const CHALLENGE = 'a'.repeat(43)
const TEXT = memoKo.memo.appLogin

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }

const requestSocial = mock<(request: SocialRequest) => Promise<unknown>>(async () => ({ data: { url: 'https://x.example' }, error: null }))
const createAppCode = mock<(challenge: string) => Promise<{ code: string }>>(async () => ({ code: 'once' }))
const session: { current: { user: { name: string } } | null } = { current: null }

mock.module('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }) }))
mock.module('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial }, signOut: mock() } }))
mock.module('@entities/auth/session.server', () => ({ getHubSession: async () => session.current }))
mock.module('@entities/auth/app-code.api', () => ({ createAppCode }))
mockNextIntl(memoKo)

const { default: AppLoginPage } = await import('@app/sites/memo/login/app/page')

const show = async (query: Record<string, string>) => {
    const page = await AppLoginPage({ searchParams: Promise.resolve(query) })
    await act(async () => {
        render(
            <QueryClientProvider client={new QueryClient()}>
                <SetLocaleContext value={() => {}}>
                    <TooltipProvider>{page}</TooltipProvider>
                </SetLocaleContext>
            </QueryClientProvider>,
        )
    })
}

beforeEach(() => {
    session.current = null
    requestSocial.mockClear()
    createAppCode.mockClear()
})
afterEach(cleanup)

describe('앱이 여는 로그인', () => {
    test('앱에서 고른 계정으로 바로 로그인하고 이 화면으로 돌아온다', async () => {
        await show({ challenge: CHALLENGE, provider: 'google' })

        expect(requestSocial).toHaveBeenCalledTimes(1)
        const [request] = requestSocial.mock.calls[0]
        expect(request.provider).toBe('google')
        expect(new URL(request.callbackURL).search).toBe(`?challenge=${CHALLENGE}`)
    })

    test('실패하고 돌아오면 다시 시작하지 않고 값은 그대로 남는다', async () => {
        await show({ next: `/login/app?challenge=${CHALLENGE}`, provider: 'google', error: 'access_denied' })

        expect(requestSocial).not.toHaveBeenCalled()
        expect(screen.queryByText(TEXT.brokenTitle)).toBeNull()
    })

    test('로그인되어 있으면 계정을 보이고, 누른 뒤에만 코드를 받는다', async () => {
        session.current = { user: { name: '김하늘' } }
        await show({ challenge: CHALLENGE, provider: 'github' })

        expect(requestSocial).not.toHaveBeenCalled()
        expect(createAppCode).not.toHaveBeenCalled()
        expect(screen.getByRole('alert').textContent).toContain('김하늘')
        await act(async () => fireEvent.click(screen.getByRole('button', { name: TEXT.open })))
        expect(createAppCode).toHaveBeenCalledWith(CHALLENGE)
    })

    test('앱이 만들지 않은 주소에서는 앱에서 다시 시작하라고 한다', async () => {
        await show({ challenge: 'short' })

        expect(screen.getByText(TEXT.brokenTitle)).toBeTruthy()
    })
})
