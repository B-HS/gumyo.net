import { describe, expect, test } from 'bun:test'
import { hasSessionCookie, pickLoginCookies } from '@shared/api/hub-cookie'

describe('로그인 쿠키 고르기', () => {
    test('앞부분이 같은 쿠키를 값과 순서를 바꾸지 않고 모두 고른다', () => {
        const header =
            'theme=dark;better-auth.session_token=a.b%3D=; __Secure-better-auth.session_token=c;  __Host-better-auth.state=d; better-auth.session_token=e'

        expect(pickLoginCookies(header, 'better-auth.session_token')).toEqual([
            'better-auth.session_token=a.b%3D=',
            '__Secure-better-auth.session_token=c',
            '__Host-better-auth.state=d',
            'better-auth.session_token=e',
        ])
    })

    test.each([null, '', ';', 'better-auth', 'theme=better-auth.x', 'round-trip.session_token=a', 'tripsession_token=a'])(
        '%p 에는 고를 것이 없다',
        (header) => {
            expect(pickLoginCookies(header, 'trip.session_token')).toEqual([])
            expect(pickLoginCookies(header, 'better-auth.session_token')).toEqual([])
        },
    )
})

describe('세션 쿠키 확인', () => {
    test.each([
        ['trip.session_token=a', 'trip.session_token'],
        ['theme=dark; __Secure-trip.session_token=a', 'trip.session_token'],
        ['__Host-iidx.session=abc', 'iidx.session'],
        ['iidx.session=abc', 'iidx.session'],
        ['__Host-iidx.session=abc', '__Host-iidx.session'],
        ['iidx.session=; __Host-iidx.session=abc', 'iidx.session'],
    ] as const)('%p 에는 %s 가 있다', (header, sessionCookieName) => {
        expect(hasSessionCookie(header, sessionCookieName)).toBe(true)
    })

    test.each([
        [null, 'iidx.session'],
        ['__Host-iidx.session=', 'iidx.session'],
        ['__Host-iidx.session', 'iidx.session'],
        ['__Host-iidx.sso=a', 'iidx.session'],
        ['iidx.session_token=a', 'iidx.session'],
        ['__Host-rbms.session=a', 'iidx.session'],
        ['trip.session_data=a', 'trip.session_token'],
        ['better-auth.session_token=a', 'trip.session_token'],
    ] as const)('%p 에는 %s 가 없다', (header, sessionCookieName) => {
        expect(hasSessionCookie(header, sessionCookieName)).toBe(false)
    })
})
