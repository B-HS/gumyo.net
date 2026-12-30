import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@entities/auth/session.schema'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }
const ADMIN = { ...USER, role: 'admin' }
const NOT_FOUND = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' }

const readHubSession = mock<() => Promise<{ user: SessionUser } | null>>()

mock.module('@entities/auth/session.server', () => ({ readHubSession }))

const { requireHubAdmin, requireHubUser } = await import('@entities/auth/require-viewer.server')

const redirectTo = (href: string) => ({ digest: expect.stringMatching(new RegExp(`^NEXT_REDIRECT;\\w+;${RegExp.escape(href)};307;$`)) })

describe('requireHubUser', () => {
    test('로그인했으면 역할과 관계없이 사용자를 준다', async () => {
        readHubSession.mockResolvedValueOnce({ user: USER }).mockResolvedValueOnce({ user: ADMIN })

        expect(await requireHubUser({ nextPath: '/calendar' })).toEqual(USER)
        expect(await requireHubUser({ nextPath: '/manage' })).toEqual(ADMIN)
    })

    test('로그인하지 않았으면 쿼리까지 든 돌아올 주소를 가지고 로그인 화면으로 간다', async () => {
        readHubSession.mockResolvedValueOnce(null)

        await expect(requireHubUser({ nextPath: '/calendar?view=week&date=2026-12-25' })).rejects.toMatchObject(
            redirectTo('/login?next=%2Fcalendar%3Fview%3Dweek%26date%3D2026-12-25'),
        )
    })

    test('로그인 주소를 사이트가 고른다', async () => {
        readHubSession.mockResolvedValueOnce(null)

        await expect(requireHubUser({ nextPath: '/admin/users', loginPath: '/admin/login' })).rejects.toMatchObject(
            redirectTo('/admin/login?next=%2Fadmin%2Fusers'),
        )
    })
})

test('세션을 읽지 못하면 로그인 화면이나 404 가 아니라 오류 화면으로 간다', async () => {
    const failure = new Error('hub 가 답하지 않는다')
    readHubSession.mockRejectedValueOnce(failure).mockRejectedValueOnce(failure)

    await expect(requireHubUser({ nextPath: '/calendar' })).rejects.toBe(failure)
    await expect(requireHubAdmin()).rejects.toBe(failure)
})

describe('requireHubAdmin', () => {
    test('관리자면 사용자를 준다', async () => {
        readHubSession.mockResolvedValueOnce({ user: ADMIN })

        expect(await requireHubAdmin()).toEqual(ADMIN)
    })

    test.each([
        ['비로그인', null],
        ['일반 사용자', { user: USER }],
        ['역할이 null 인 사용자', { user: { ...USER, role: null } }],
        ['역할이 없는 사용자', { user: { id: USER.id, name: USER.name, email: USER.email } }],
        ['모르는 역할', { user: { ...USER, role: 'administrator' } }],
    ])('%s 은 로그인으로 보내지 않고 404 다', async (_name, session) => {
        readHubSession.mockResolvedValueOnce(session)

        await expect(requireHubAdmin()).rejects.toMatchObject(NOT_FOUND)
    })
})
