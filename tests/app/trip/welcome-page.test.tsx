import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import en from '@shared/trip/messages/en.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const REQUEST_PATH = '/en/welcome?next=%2Fen%2Ftrips%2F1'
const LOGIN_PATH = `/en/login?next=${encodeURIComponent(REQUEST_PATH)}`
const SITE_SESSION_PATH = '/api/trip/auth/get-session?disableRefresh=true'
const HUB_SESSION_PATH = '/api/auth/get-session?disableRefresh=true'
const ACCEPT_PATH = '/api/trip/me/invites/accept'
const HUB_USER = { id: 'user-1', name: '현석', email: 'user@example.test', image: null, role: 'user' }
const SITE_USER = { ...HUB_USER, username: 'hyunseok', hasProfile: true, hasAgreed: true }

const readHeaders = mock(async () => new Headers())

mockNextIntl(en, 'en')
void mock.module('next/headers', () => ({ headers: readHeaders }))
void mock.module('@widgets/trip/auth/auth-layout', () => ({ AuthLayout: () => null }))
void mock.module('@widgets/trip/auth/welcome-widget', () => ({ WelcomeWidget: () => null }))

const { default: WelcomePage } = await import('@app/sites/trip/[locale]/(public)/welcome/page')

const openPage = async () => WelcomePage({ params: Promise.resolve({ locale: 'en' }), searchParams: Promise.resolve({ next: '/en/trips/1' }) })

const answerHub = (answers: Record<string, () => Response>) => stubHub(({ path }) => answers[path]?.() ?? createErrorResponse(404, 'NOT_FOUND', path))

const createRedirect = (path: string) => ({ digest: expect.stringContaining(`;${path};`) })

beforeEach(() => {
    readHeaders.mockResolvedValue(new Headers({ 'cookie': 'better-auth.session_token=a', 'x-request-path': REQUEST_PATH }))
})

afterEach(() => {
    mock.restore()
})

test('이 사이트에서만 정지된 사람은 이유가 보이는 로그인 화면으로 보낸다', async () => {
    answerHub({ [SITE_SESSION_PATH]: () => Response.json(null), [HUB_SESSION_PATH]: () => Response.json({ user: HUB_USER }) })

    await expect(openPage()).rejects.toMatchObject(createRedirect(`${LOGIN_PATH}&error=BANNED_USER`))
})

test('세션이 끝난 사람과 비로그인은 이유 없이 로그인 화면으로 보낸다', async () => {
    answerHub({ [SITE_SESSION_PATH]: () => Response.json(null), [HUB_SESSION_PATH]: () => Response.json(null) })
    await expect(openPage()).rejects.toMatchObject(createRedirect(LOGIN_PATH))

    readHeaders.mockResolvedValue(new Headers({ 'x-request-path': REQUEST_PATH }))
    const calls = answerHub({})
    await expect(openPage()).rejects.toMatchObject(createRedirect(LOGIN_PATH))
    expect(calls).toEqual([])
})

test('정지됐는지 읽지 못하면 비로그인으로 다루지 않는다', async () => {
    answerHub({ [SITE_SESSION_PATH]: () => Response.json(null), [HUB_SESSION_PATH]: () => createErrorResponse(503, 'SERVICE_UNAVAILABLE', 'x') })

    await expect(openPage()).rejects.toMatchObject({ status: 503 })
})

test('프로필이 있는 사람은 기다리던 초대를 받은 뒤 가려던 화면으로 간다', async () => {
    const calls = answerHub({
        [SITE_SESSION_PATH]: () => Response.json({ user: SITE_USER }),
        [ACCEPT_PATH]: () => createDataResponse({ accepted: 1 }),
    })

    await expect(openPage()).rejects.toMatchObject(createRedirect('/en/trips/1'))
    expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual([`GET ${SITE_SESSION_PATH}`, `POST ${ACCEPT_PATH}`])
})

test('초대를 받지 못해도 가려던 화면으로 간다', async () => {
    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    answerHub({
        [SITE_SESSION_PATH]: () => Response.json({ user: SITE_USER }),
        [ACCEPT_PATH]: () => createErrorResponse(503, 'SERVICE_UNAVAILABLE', 'x'),
    })

    await expect(openPage()).rejects.toMatchObject(createRedirect('/en/trips/1'))
    expect(logError).toHaveBeenCalledTimes(1)
})

test('프로필이 없는 사람에게는 화면을 보이고 초대를 받지 않는다', async () => {
    const calls = answerHub({ [SITE_SESSION_PATH]: () => Response.json({ user: { ...SITE_USER, hasProfile: false } }) })

    expect(await openPage()).toBeDefined()
    expect(calls).toHaveLength(1)
})
