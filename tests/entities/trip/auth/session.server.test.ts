import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const LOGIN_COOKIE = 'better-auth.session_token=a'
const VISITOR_ADDRESS = '203.0.113.7'
const USER = {
    id: 'user-1',
    name: '현석',
    email: 'user@example.test',
    username: 'hyunseok',
    image: null,
    role: 'user',
    hasProfile: true,
    hasAgreed: true,
}

const readHeaders = mock(async () => new Headers())
const redirect = mock((target: { href: string; locale: string }) => {
    throw new Error(`${target.locale} ${target.href}`)
})
void mock.module('next/headers', () => ({ headers: readHeaders }))
void mock.module('next-intl/server', () => ({ getLocale: async () => 'ja' }))
void mock.module('@shared/i18n/navigation', () => ({ redirect }))

const { getServerSession, requireUser } = await import('@entities/trip/auth/session.server')

beforeEach(() => {
    readHeaders.mockResolvedValue(
        new Headers({
            'cookie': `trip.session_token=old; ${LOGIN_COOKIE}`,
            'x-forwarded-for': VISITOR_ADDRESS,
            'x-request-path': '/ja/trips/1?tab=days',
        }),
    )
})

afterEach(() => {
    mock.restore()
})

test('hub 의 세션을 늘리지 않고 읽고, 화면에 쓰는 칸만 남긴다', async () => {
    const calls = stubHub(() => Response.json({ session: { expiresAt: 'x' }, user: { ...USER, emailVerified: true } }))

    expect(await getServerSession()).toEqual({ user: USER })
    expect(calls).toMatchObject([{ path: '/api/trip/auth/get-session?disableRefresh=true', init: { cache: 'no-store' } }])
    expect([calls[0]?.headers.get('Cookie'), calls[0]?.headers.get('X-Forwarded-For')]).toEqual([LOGIN_COOKIE, VISITOR_ADDRESS])
})

test('hub 의 쿠키가 없으면 묻지 않는다', async () => {
    readHeaders.mockResolvedValue(new Headers({ cookie: 'trip.session_token=old' }))
    const calls = stubHub(() => Response.json(null))

    expect(await getServerSession()).toBeNull()
    expect(calls).toEqual([])
})

test('만료된 쿠키로 열면 보던 주소를 붙여 그 언어의 로그인 화면으로 보낸다', async () => {
    stubHub(() => Response.json(null))

    await expect(requireUser()).rejects.toThrow('ja /login?next=%2Fja%2Ftrips%2F1%3Ftab%3Ddays')
})

test.each([
    ['프로필이 없는 사람', { username: null, hasProfile: false, hasAgreed: false }],
    ['바뀐 약관에 동의하지 않은 사람', { hasAgreed: false }],
])('%s 은 보던 주소를 붙여 동의를 받는 화면으로 보낸다', async (_name, values) => {
    stubHub(() => Response.json({ user: { ...USER, ...values } }))

    await expect(requireUser()).rejects.toThrow('ja /welcome?next=%2Fja%2Ftrips%2F1%3Ftab%3Ddays')
})

test('세션을 읽지 못하면 비로그인으로 다루지 않는다', async () => {
    stubHub(() => createErrorResponse(503, 'SERVICE_UNAVAILABLE', 'error.internal'))

    await expect(requireUser()).rejects.toMatchObject({ status: 503 })
})
