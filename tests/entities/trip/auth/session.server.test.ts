import { beforeEach, expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const readHeaders = mock(async () => new Headers())
const getSession = mock(async (): Promise<{ user: { id: string; role: string } } | null> => null)
const redirect = mock((target: { href: string; locale: string }) => {
    throw new Error(`${target.locale} ${target.href}`)
})
void mock.module('next/headers', () => ({ headers: readHeaders }))
void mock.module('next-intl/server', () => ({ getLocale: async () => 'ja' }))
void mock.module('@shared/i18n/navigation', () => ({ redirect }))
void mock.module('@entities/trip/auth/auth.server', () => ({ getAuth: () => ({ api: { getSession } }) }))

const { requireAdmin, requireUser } = await import('@entities/trip/auth/session.server')
const { withSession } = await import('@entities/trip/auth/with-session.server')

beforeEach(() => {
    readHeaders.mockResolvedValue(new Headers({ 'cookie': 'trip.session_token=a', 'x-request-path': '/ja/trips/1?tab=days' }))
    getSession.mockResolvedValue({ user: { id: 'user-1', role: 'user' } })
})

test('만료된 쿠키로 열면 보던 주소를 붙여 그 언어의 로그인 화면으로 보낸다', async () => {
    getSession.mockResolvedValue(null)

    await expect(requireUser()).rejects.toThrow('ja /login?next=%2Fja%2Ftrips%2F1%3Ftab%3Ddays')
})

test('관리자가 아니면 거절한다', async () => {
    expect(await requireUser()).toMatchObject({ id: 'user-1' })
    await expect(requireAdmin()).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 })

    getSession.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } })
    expect(await requireAdmin()).toMatchObject({ id: 'admin-1' })
})

test('로그인하지 않은 API 요청은 401 이고 처리 함수를 부르지 않는다', async () => {
    getSession.mockResolvedValue(null)
    const handler = mock(async () => new Response())
    const response = await withSession(handler)(new Request('https://trip.test/api/trips'), {})

    expect([response.status, await response.json()]).toEqual([
        401,
        { success: false, error: { code: 'UNAUTHORIZED', message: 'error.unauthorized' } },
    ])
    expect(handler).not.toHaveBeenCalled()
})
