import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const SESSION_COOKIE = '__Host-rbms.session=token'
let cookieHeader = SESSION_COOKIE
let locale = 'ko'

const redirect = mock((target: { href: string; locale: string }) => {
    throw new Error(`${target.locale} ${target.href}`)
})
const rememberedResults = new Map<unknown, unknown>()
const react = await import('react')

mock.module('react', () => ({
    ...react,
    cache: (read: () => unknown) => () => {
        if (!rememberedResults.has(read)) rememberedResults.set(read, read())
        return rememberedResults.get(read)
    },
}))
mock.module('next/headers', () => ({ headers: async () => new Headers({ Cookie: cookieHeader }) }))
mock.module('next-intl/server', () => ({ getLocale: async () => locale }))
mock.module('@shared/i18n/navigation', () => ({
    redirect,
    getPathname: ({ href, locale: target }: { href: string; locale: string }) => (target === 'ko' ? href : `/${target}${href}`),
}))

const { getSession, readSession, requireAdmin, requireUser } = await import('@entities/rbms/auth/session.server')

const USER = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' }
const paths: string[] = []
let answer: unknown = null
let status = 200

const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: ({ url }) => {
        const { pathname, search } = new URL(url)
        paths.push(`${pathname}${search}`)
        return Response.json(answer, { status })
    },
})

const signIn = (role: string) => {
    answer = { session: { expiresAt: '2026-12-31T00:00:00.000Z' }, user: { ...USER, role } }
}

beforeEach(() => {
    process.env.HUB_API_URL = server.url.origin
    rememberedResults.clear()
    paths.length = 0
    cookieHeader = SESSION_COOKIE
    locale = 'ko'
    answer = null
    status = 200
})

afterAll(() => {
    delete process.env.HUB_API_URL
    return server.stop(true)
})

test('hub 의 rbms 세션을 연장하지 않고 읽는다', async () => {
    signIn('user')

    expect(await readSession()).toEqual({ user: USER })
    expect(paths).toEqual(['/api/rbms/auth/get-session?disableRefresh=true'])
})

test('다른 사이트의 쿠키만 있으면 hub 를 부르지 않는다', async () => {
    cookieHeader = 'better-auth.session_token=a; __Host-iidx.session=b'

    expect(await getSession()).toBeNull()
    expect(paths).toEqual([])
})

describe('화면의 로그인 확인', () => {
    test('비로그인이면 언어를 유지한 주소로 로그인 화면을 연다', async () => {
        locale = 'ja'

        await expect(requireUser('/folders')).rejects.toThrow('ja /login?next=%2Fja%2Ffolders')
    })

    test('관리자가 아니면 홈으로 보내고 관리자는 통과시킨다', async () => {
        signIn('user')
        await expect(requireAdmin('/admin/builds')).rejects.toThrow('ko /')

        rememberedResults.clear()
        signIn('admin')
        expect((await requireAdmin('/admin/builds')).role).toBe('admin')
    })

    test('세션을 읽지 못한 것은 비로그인으로 보지 않는다', async () => {
        status = 503

        await expect(requireUser('/folders')).rejects.toMatchObject({ status: 503 })
        expect(redirect).not.toHaveBeenCalledWith({ href: '/login?next=%2Ffolders', locale: 'ko' })
    })
})
