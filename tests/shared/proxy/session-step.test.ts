import { describe, expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { NextRequest } = await import('next/server')
const { redirectToLogin } = await import('@shared/proxy/session-step')

const ORIGIN = 'http://localhost:3000'
const CONFIG = { protectedPatterns: [/^\/trips(?:\/|$)/], loginPath: '/login' }

const step = (
    page: { pathname: string; localePrefix?: string; search?: string },
    { cookie, ...config }: { cookie?: string; cookiePrefix?: string; loginPath?: string } = {},
) => {
    const { pathname, localePrefix = '', search = '' } = page
    const request = new NextRequest(`${ORIGIN}${localePrefix}${pathname}${search}`, { headers: cookie === undefined ? {} : { cookie } })
    return redirectToLogin(request, { ...CONFIG, ...config }, { pathname, localePrefix })
}

const readLocation = (response: ReturnType<typeof step>) => {
    const location = new URL(response?.headers.get('location') ?? '')
    return { origin: location.origin, pathname: location.pathname, next: location.searchParams.get('next'), names: [...location.searchParams.keys()] }
}

describe('세션 쿠키가 없을 때', () => {
    test('언어 접두사와 쿼리를 담은 next 를 가지고 로그인 화면으로 보낸다', () => {
        const response = step({ pathname: '/trips/3', localePrefix: '/en', search: '?tab=a&day=2' })

        expect(response?.status).toBe(307)
        expect(readLocation(response)).toEqual({ origin: ORIGIN, pathname: '/en/login', next: '/en/trips/3?tab=a&day=2', names: ['next'] })
    })

    test('기본 언어에는 접두사가 없고 사이트가 정한 로그인 주소를 쓴다', () => {
        expect(readLocation(step({ pathname: '/trips' }, { loginPath: '/admin/login' }))).toMatchObject({ pathname: '/admin/login', next: '/trips' })
    })

    test('인코딩한 주소는 풀지 않고 넘긴다', () => {
        expect(readLocation(step({ pathname: '/trips/%EA%B0%80', search: '?q=%26' })).next).toBe('/trips/%EA%B0%80?q=%26')
    })

    test('다른 이름이나 다른 접두사의 쿠키는 세션으로 보지 않는다', () => {
        ;['theme=dark', 'trip.session_token=', 'better-auth.session_token=a', 'xtrip.session_token=a'].forEach((cookie) => {
            expect(step({ pathname: '/trips' }, { cookie, cookiePrefix: 'trip' })).not.toBeNull()
        })
    })

    test('막지 않는 화면은 그대로 연다', () => {
        expect(step({ pathname: '/' })).toBeNull()
        expect(step({ pathname: '/tripsters' })).toBeNull()
        expect(step({ pathname: '/login' })).toBeNull()
    })
})

describe('세션 쿠키가 있을 때', () => {
    test.each([
        ['better-auth.session_token=a', undefined],
        ['__Secure-better-auth.session_token=a', undefined],
        ['theme=dark; __Secure-trip.session_token=a', 'trip'],
    ])('%s 와 접두사 %p 는 통과한다', (cookie, cookiePrefix) => {
        expect(step({ pathname: '/trips' }, { cookie, cookiePrefix })).toBeNull()
    })
})
