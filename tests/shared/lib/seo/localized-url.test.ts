import { describe, expect, test } from 'bun:test'
import {
    getAbsoluteUrl,
    getLanguageAlternates,
    getLocalizedPath,
    getLocalizedPaths,
    getLocalizedUrl,
    getSiteLocales,
} from '@shared/lib/seo/localized-url'

const TEST_ORIGIN = 'https://preview.example.test'

test.each([
    ['trip', '/', undefined, '/'],
    ['trip', '/', 'en', '/en'],
    ['trip', '/boards', 'ja', '/ja/boards'],
    ['trip', '/s/osaka', 'en', '/en/s/osaka'],
    ['trip', 's/osaka', 'en', '/en/s/osaka'],
    ['trip', 's/osaka', undefined, '/s/osaka'],
    ['iidx-rank', '/board', undefined, '/board'],
    ['iidx-rank', '/board?page=2', 'en', '/en/board?page=2'],
    ['scan-cropper', '/pwa', undefined, '/pwa'],
    ['scan-cropper', '/pwa', 'ko', '/ko/pwa'],
    ['resume', '/', undefined, '/ko'],
    ['resume', '/', 'ja', '/jp'],
    ['blog', '/article', undefined, '/article'],
] as const)('%s 의 %s 를 %s 로 열면 %s 다', (site, path, locale, expected) => {
    expect(getLocalizedPath(site, path, locale)).toBe(expected)
})

test('언어가 하나인 사이트는 경로를 그대로 둔다', () => {
    expect(getLocalizedPaths('trip', ['/login', '/trips'])).toEqual(['/login', '/ja/login', '/en/login', '/trips', '/ja/trips', '/en/trips'])
    expect(getLocalizedPaths('blog', ['/login'])).toEqual(['/login'])
})

test('접두사가 없는 사이트의 언어는 기본 언어 하나다', () => {
    expect(getSiteLocales('keyboard-studio')).toEqual(['en'])
    expect(getSiteLocales('storage')).toEqual(['ko'])
    expect(getSiteLocales('scan-cropper')).toEqual(['ko', 'ja', 'en'])
})

describe('getAbsoluteUrl', () => {
    test('루트는 끝 슬래시가 없고 언어를 붙이지 않는다', () => {
        expect(getAbsoluteUrl('blog', '/')).toBe('https://blog.gumyo.net')
        expect(getAbsoluteUrl('resume', '/sitemap.xml')).toBe('https://resume.gumyo.net/sitemap.xml')
        expect(getAbsoluteUrl('resume', 'sitemap.xml')).toBe('https://resume.gumyo.net/sitemap.xml')
        expect(getAbsoluteUrl('iidx-rank', '/api/files/board/a.png')).toBe('https://iidx.hyns.dev/api/files/board/a.png')
    })

    test('완성된 주소는 그대로 돌려준다', () => {
        expect(getAbsoluteUrl('blog', 'https://images.example.test')).toBe('https://images.example.test')
        expect(getAbsoluteUrl('blog', 'https://images.example.test/a.png?w=1#x')).toBe('https://images.example.test/a.png?w=1#x')
    })

    test('넘긴 주소를 운영 주소 대신 쓴다', () => {
        expect(getAbsoluteUrl('blog', '/', { origin: TEST_ORIGIN })).toBe(TEST_ORIGIN)
        expect(getAbsoluteUrl('blog', '/feed.xml', { origin: TEST_ORIGIN })).toBe(`${TEST_ORIGIN}/feed.xml`)
    })
})

test.each([
    ['trip', '/', undefined, 'https://trip.gumyo.net'],
    ['trip', '/', 'en', 'https://trip.gumyo.net/en'],
    ['iidx-rank', '/', 'ja', 'https://iidx.hyns.dev/ja'],
    ['iidx-rank', '/table', 'ko', 'https://iidx.hyns.dev/table'],
    ['resume', '/', undefined, 'https://resume.gumyo.net/ko'],
] as const)('%s 의 %s 를 %s 로 연 절대 주소는 %s 다', (site, path, locale, expected) => {
    expect(getLocalizedUrl(site, path, { locale })).toBe(expected)
})

describe('getLanguageAlternates', () => {
    test('모든 언어와 기본 언어를 가리키는 x-default 를 만든다', () => {
        expect(getLanguageAlternates('iidx-rank', '/u/tester')).toEqual({
            'ko': 'https://iidx.hyns.dev/u/tester',
            'ja': 'https://iidx.hyns.dev/ja/u/tester',
            'en': 'https://iidx.hyns.dev/en/u/tester',
            'x-default': 'https://iidx.hyns.dev/u/tester',
        })
    })

    test('resume 의 일본어는 hreflang 이 ja 이고 주소가 /jp 다', () => {
        expect(getLanguageAlternates('resume', '/')).toEqual({
            'ko': 'https://resume.gumyo.net/ko',
            'ja': 'https://resume.gumyo.net/jp',
            'en': 'https://resume.gumyo.net/en',
            'x-default': 'https://resume.gumyo.net/ko',
        })
    })

    test('기본 언어가 영어인 사이트의 x-default 는 접두사가 없는 주소다', () => {
        expect(getLanguageAlternates('scan-cropper', '/', { origin: TEST_ORIGIN })).toEqual({
            'ko': `${TEST_ORIGIN}/ko`,
            'ja': `${TEST_ORIGIN}/ja`,
            'en': TEST_ORIGIN,
            'x-default': TEST_ORIGIN,
        })
    })

    test('언어가 하나인 사이트는 빈 객체다', () => {
        expect(getLanguageAlternates('blog', '/article')).toEqual({})
    })
})
