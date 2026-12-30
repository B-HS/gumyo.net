import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QUERY_KEY } from '@shared/query/query-key'
import type { SocialLoginPanelProps } from '@widgets/login/social-login-panel'
import { SOCIAL_LOGIN_TEXT } from '@widgets/login/social-login-text.constant'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }
type RequestOptions = { onError: (context: { response: Response }) => void }
type AuthAnswer = { data?: { url: string }; error: { code?: string; status: number; message?: string } | null }
type PanelOverrides = Partial<Pick<SocialLoginPanelProps, 'user' | 'backPath' | 'errorMessage' | 'failedProvider' | 'locale'>>

const requestSocial = mock<(request: SocialRequest, options: RequestOptions) => Promise<AuthAnswer>>()
const requestSignOut = mock<() => Promise<AuthAnswer>>()
const refresh = mock()

mock.module('@entities/auth/auth-client', () => ({ authClient: { signIn: { social: requestSocial }, signOut: requestSignOut } }))
mock.module('next/navigation', () => ({ useRouter: () => ({ refresh }) }))

const { SocialLoginPanel } = await import('@widgets/login/social-login-panel')

notifyManager.setScheduler(queueMicrotask)

const LABELS = SOCIAL_LOGIN_TEXT.ko
const RETURN_ERROR = 'Google 인증을 마치지 못했습니다.'
const NEXT_PATH = '/calendar?view=month'
const USER = { name: '김하늘' }
const SIGNED_IN_ALERT = `김하늘 계정으로 로그인되어 있습니다${LABELS.signedInHint}`
const OK: AuthAnswer = { data: { url: 'https://provider.example/authorize' }, error: null }

const renderPanel = (props: PanelOverrides = {}, queryClient = new QueryClient()) =>
    render(
        <QueryClientProvider client={queryClient}>
            <SocialLoginPanel
                locale='ko'
                user={null}
                nextPath={NEXT_PATH}
                providers={['github', 'google']}
                errorMessage={null}
                description='로그인하여 시작하세요.'
                featureTitle='주요 기능'
                features={[]}
                {...props}
            />
        </QueryClientProvider>,
    )

const press = async (name: string | RegExp) => {
    await act(async () => fireEvent.click(screen.getByRole('button', { name })))
}
const readBackHref = () => screen.getByRole('link', { name: LABELS.back }).getAttribute('href')
const readAlerts = () => screen.queryAllByRole('alert').map(({ textContent }) => textContent)

beforeEach(() => {
    requestSocial.mockReset()
    requestSocial.mockImplementation(async () => OK)
    requestSignOut.mockReset()
    requestSignOut.mockImplementation(async () => OK)
    refresh.mockReset()
    window.history.replaceState(null, '', '/login?next=%2Fcalendar')
})

describe('로그인하기 전', () => {
    test('돌아올 주소와, 로그인 화면에 next 와 제공자를 붙인 실패 주소를 지금 도메인으로 보낸다', async () => {
        renderPanel()

        await press(LABELS.providers.google)

        expect(requestSocial.mock.calls).toHaveLength(1)
        const [{ provider, callbackURL, errorCallbackURL }] = requestSocial.mock.calls[0]
        const errorUrl = new URL(errorCallbackURL)
        expect([provider, callbackURL]).toEqual(['google', `${window.location.origin}${NEXT_PATH}`])
        expect([errorUrl.origin, errorUrl.pathname]).toEqual([window.location.origin, '/login'])
        expect(Object.fromEntries(errorUrl.searchParams)).toEqual({ next: NEXT_PATH, provider: 'google' })
    })

    test('관리 화면의 로그인 주소에서도 실패하면 그 화면으로 돌아온다', async () => {
        window.history.replaceState(null, '', '/manage/login')
        renderPanel()

        await press(LABELS.providers.github)

        expect(new URL(requestSocial.mock.calls[0][0].errorCallbackURL).pathname).toBe('/manage/login')
    })

    test('이동하는 동안 잠그고 뒤로 돌아오면 푼다', async () => {
        renderPanel()
        await press(LABELS.providers.github)
        expect(screen.getByRole('button', { name: LABELS.providers.google }).hasAttribute('disabled')).toBe(true)

        act(() => {
            window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
        })

        expect(screen.getByRole('button', { name: LABELS.providers.google }).hasAttribute('disabled')).toBe(false)
        expect(screen.getByRole('button', { name: LABELS.providers.github }).hasAttribute('aria-busy')).toBe(false)
    })

    test('서버가 거절했을 때와 네트워크가 끊겼을 때의 안내가 다르다', async () => {
        renderPanel()
        requestSocial.mockResolvedValueOnce({ error: { code: 'INVALID_ORIGIN', status: 403 } })
        await press(LABELS.providers.github)
        expect(readAlerts()).toEqual([`${LABELS.signInFailed}${LABELS.tryAgainLater}${LABELS.retry}`])

        requestSocial.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        await press(LABELS.providers.github)
        expect(readAlerts()).toEqual([`${LABELS.signInFailed}${LABELS.networkFailed}${LABELS.retry}`])
    })

    const refuse = (status: number, code?: string) =>
        requestSocial.mockImplementationOnce(async (_request, { onError }) => {
            onError({ response: new Response(null, { status, headers: { 'Retry-After': '37' } }) })
            return { error: { status, code } }
        })

    test.each([
        [429, undefined, '요청이 많습니다. 37초 뒤 다시 시도해 주세요.'],
        [503, undefined, '지금은 사용할 수 없습니다. 37초 뒤 다시 시도해 주세요.'],
        [502, undefined, '지금은 사용할 수 없습니다. 잠시 뒤 다시 시도해 주세요.'],
        [503, 'SERVICE_NOT_CONFIGURED', LABELS.tryAgainLater],
    ])('%p %p 로 거절되면 이유와 기다릴 시간을 알린다', async (status, code, message) => {
        renderPanel()
        refuse(status, code)
        await press(LABELS.providers.github)

        expect(readAlerts()).toEqual([`${LABELS.signInFailed}${message}${LABELS.retry}`])
    })

    test.each([
        ['en', 429, '37', 'Too many requests. Please try again in 37 seconds.'],
        ['en', 503, null, 'The service is not available right now. Please try again in a moment.'],
        ['ja', 429, '37', 'リクエストが多すぎます。37 秒後にもう一度お試しください。'],
        ['ja', 503, null, '現在ご利用いただけません。しばらくしてからもう一度お試しください。'],
    ] as const)('%s 화면은 그 언어로 알린다', async (locale, status, wait, message) => {
        const { providers, signInFailed, retry } = SOCIAL_LOGIN_TEXT[locale]
        requestSocial.mockImplementationOnce(async (_request, { onError }) => {
            onError({ response: new Response(null, { status, headers: wait === null ? {} : { 'Retry-After': wait } }) })
            return { error: { status } }
        })
        renderPanel({ locale })
        await press(providers.github)

        expect(readAlerts()).toEqual([`${signInFailed}${message}${retry}`])
    })

    test('여기서 누른 로그인이 실패하면 그 제공자로 다시 시도하고, 다시 시도하는 동안에도 안내와 초점이 남는다', async () => {
        renderPanel()
        requestSocial.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        await press(LABELS.providers.google)
        const failedAlerts = readAlerts()
        const retry = screen.getByRole('button', { name: LABELS.retry })

        retry.focus()
        await press(LABELS.retry)

        expect(requestSocial.mock.calls.map(([{ provider }]) => provider)).toEqual(['google', 'google'])
        expect(readAlerts()).toEqual(failedAlerts)
        expect(document.activeElement === retry).toBe(true)
        expect(retry.getAttribute('aria-busy')).toBe('true')
    })

    test('돌아가기는 돌아올 주소로 가고, 따로 넘긴 주소가 있으면 그곳으로 간다', () => {
        renderPanel()
        expect(readBackHref()).toBe(NEXT_PATH)
        expect(readAlerts()).toEqual([])
        cleanup()

        renderPanel({ backPath: '/' })
        expect(readBackHref()).toBe('/')
    })

    test('돌아가기의 주소를 따로 넘겨도 로그인한 뒤에는 원래 주소로 돌아온다', async () => {
        renderPanel({ backPath: '/' })

        await press(LABELS.providers.github)

        expect(requestSocial.mock.calls[0][0].callbackURL).toBe(`${window.location.origin}${NEXT_PATH}`)
    })
})

describe('실패하고 돌아온 화면', () => {
    test('이유를 보이고 같은 제공자로 다시 시도하며, 누른 버튼의 초점을 지킨다', async () => {
        renderPanel({ errorMessage: RETURN_ERROR, failedProvider: 'google' })
        const retry = screen.getByRole('button', { name: LABELS.retry })
        expect(screen.getByRole('alert').textContent).toContain(RETURN_ERROR)

        retry.focus()
        await press(LABELS.retry)
        await press(LABELS.retry)

        expect(requestSocial.mock.calls.map(([{ provider }]) => provider)).toEqual(['google'])
        expect(document.activeElement === retry).toBe(true)
        expect(retry.getAttribute('aria-busy')).toBe('true')
    })

    test('그 뒤에 다른 제공자가 실패하면 그 제공자로 다시 시도한다', async () => {
        renderPanel({ errorMessage: RETURN_ERROR, failedProvider: 'google' })
        requestSocial.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        await press(LABELS.providers.github)

        await press(LABELS.retry)

        expect(requestSocial.mock.calls.map(([{ provider }]) => provider)).toEqual(['github', 'github'])
    })

    test('제공자를 모르면 다시 시도를 두지 않는다', () => {
        renderPanel({ errorMessage: RETURN_ERROR })

        expect(screen.getByRole('alert').textContent).toContain(RETURN_ERROR)
        expect(screen.queryByRole('button', { name: LABELS.retry })).toBeNull()
    })
})

describe('이미 로그인한 화면', () => {
    test('이름과 돌아가기, 로그아웃만 보인다', () => {
        renderPanel({ user: USER, backPath: '/' })

        expect(readAlerts()).toEqual([SIGNED_IN_ALERT])
        expect(readBackHref()).toBe('/')
        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([LABELS.signOut])
    })

    test('로그아웃하면 이 계정으로 받은 조회를 지우고 화면을 새로 받는다', async () => {
        const queryClient = new QueryClient()
        const privateKeys = [QUERY_KEY.VIEWER.IMAGES, QUERY_KEY.HUB_CALENDAR.GROUPS, QUERY_KEY.AI.PROVIDERS, QUERY_KEY.DRIVE.QUOTA('user-1')]
        const publicKey = ['posts']
        for (const queryKey of [...privateKeys, publicKey]) queryClient.setQueryData(queryKey, ['cached'])
        renderPanel({ user: USER }, queryClient)

        await press(LABELS.signOut)

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(privateKeys.map((queryKey) => queryClient.getQueryData(queryKey))).toEqual(privateKeys.map(() => undefined))
        expect(queryClient.getQueryData<string[]>(publicKey)).toEqual(['cached'])
        expect(queryClient.getQueryData<null>(QUERY_KEY.AUTH.SESSION)).toBeNull()
    })

    test('로그아웃에 실패하면 안내하고 다시 누를 수 있다', async () => {
        renderPanel({ user: USER })
        requestSignOut.mockResolvedValueOnce({ error: { status: 500, message: 'failed' } })

        await press(LABELS.signOut)
        await waitFor(() => expect(readAlerts()).toContain(`${LABELS.signOutFailed}${LABELS.tryAgainLater}`))
        expect(refresh).not.toHaveBeenCalled()

        await press(LABELS.signOut)
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(readAlerts()).toEqual([SIGNED_IN_ALERT])
    })
})
