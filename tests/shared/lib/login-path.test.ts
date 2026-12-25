import { describe, expect, test } from 'bun:test'
import { createLoginHref, NEXT_PATH_PARAM, resolveNextPath, toSameOriginUrl } from '@shared/lib/login-path'

const FALLBACK = '/home'

const resolve = (value: string | string[] | undefined, options: Partial<Parameters<typeof resolveNextPath>[1]> = {}) =>
    resolveNextPath(value, { fallback: FALLBACK, ...options })

describe('resolveNextPath', () => {
    test('이 사이트의 경로는 쿼리와 해시까지 남긴다', () => {
        expect(resolve('/')).toBe('/')
        expect(resolve('/article/3?page=2#comments')).toBe('/article/3?page=2#comments')
        expect(resolve('/a?next=https://evil.example')).toBe('/a?next=https://evil.example')
    })

    test.each([
        'https://evil.example/',
        '//evil.example',
        '/\\evil.example',
        '/\t/evil.example',
        '/\n//evil.example',
        '/.//evil.example',
        '/a/..//evil.example',
        'javascript:alert(1)',
        'article',
        '',
        'http://[',
        '//[',
    ])('%p 는 기본 주소로 바꾼다', (value) => {
        expect(resolve(value)).toBe(FALLBACK)
    })

    test('값이 없거나 여러 개면 기본 주소를 쓴다', () => {
        expect(resolve(undefined)).toBe(FALLBACK)
        expect(resolve(['/a', '/b'])).toBe(FALLBACK)
    })

    test('로그인 화면으로 되돌아가지 않는다', () => {
        expect(['/login', '/login/', '/login?next=/a', '/login#a', '/a/../login'].map((value) => resolve(value))).toEqual(Array(5).fill(FALLBACK))
        expect(resolve('/login-guide')).toBe('/login-guide')
    })

    test('언어 접두사가 붙은 로그인 주소는 사이트가 넘긴다', () => {
        const loginPaths = ['/login', '/en/login', '/ja/login']

        expect(resolve('/en/login?next=/en', { loginPaths })).toBe(FALLBACK)
        expect(resolve('/ja/login', { loginPaths })).toBe(FALLBACK)
        expect(resolve('/en/trips', { loginPaths })).toBe('/en/trips')
    })

    test('구역을 정하면 그 안의 주소만 받는다', () => {
        const options = { loginPaths: ['/admin/login'], rootPath: '/admin' }

        expect(resolve('/admin', options)).toBe('/admin')
        expect(resolve('/admin/users?page=2', options)).toBe('/admin/users?page=2')
        expect(
            ['/administrator', '/manage', '/admin/../manage', '/admin/%2e%2e/manage', '/admin/login'].map((value) => resolve(value, options)),
        ).toEqual(Array(5).fill(FALLBACK))
    })
})

describe('createLoginHref', () => {
    test('돌아올 주소를 쿼리까지 담는다', () => {
        const href = createLoginHref('/article?tags=1,2&q=a b')

        expect(href).toStartWith('/login?')
        expect(new URL(href, 'https://example.test').searchParams.get(NEXT_PATH_PARAM)).toBe('/article?tags=1,2&q=a b')
    })

    test('홈에서는 돌아올 주소를 붙이지 않는다', () => {
        expect(createLoginHref('/')).toBe('/login')
        expect(createLoginHref('/?ref=a')).toBe('/login')
        expect(createLoginHref('/en', { loginPath: '/en/login', homePath: '/en' })).toBe('/en/login')
        expect(createLoginHref('/', { homePath: '/en' })).toBe('/login?next=%2F')
    })

    test('반만 남은 이모지가 든 주소도 링크로 만든다', () => {
        expect(createLoginHref(`/article?q=${'\u{1F600}'.slice(0, 1)}`)).toBe('/login?next=%2Farticle%3Fq%3D%EF%BF%BD')
    })

    test('만든 링크의 값은 다시 같은 주소로 풀린다', () => {
        const path = '/admin/users?q=%ED%95%9C&page=2'
        const href = createLoginHref(path, { loginPath: '/admin/login' })
        const next = new URL(href, 'https://example.test').searchParams.get(NEXT_PATH_PARAM) ?? undefined

        expect(href).toStartWith('/admin/login?next=')
        expect(resolve(next, { loginPaths: ['/admin/login'], rootPath: '/admin' })).toBe(path)
    })
})

describe('toSameOriginUrl', () => {
    test('지금 출처의 절대 주소로 바꾼다', () => {
        expect(toSameOriginUrl('/a?b=1#c')).toBe(`${window.location.origin}/a?b=1#c`)
        expect(toSameOriginUrl(`${window.location.origin}/a`)).toBe(`${window.location.origin}/a`)
    })

    test('다른 출처이거나 해석할 수 없으면 출처만 준다', () => {
        expect(['https://evil.example/a', '//evil.example', 'http://['].map(toSameOriginUrl)).toEqual(Array(3).fill(window.location.origin))
    })
})
