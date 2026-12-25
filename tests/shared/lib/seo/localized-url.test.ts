import { expect, test } from 'bun:test'
import { getLocalizedPath, getLocalizedPaths } from '@shared/lib/seo/localized-url'

test.each([
    ['trip', '/', undefined, '/'],
    ['trip', '/', 'en', '/en'],
    ['trip', '/boards', 'ja', '/ja/boards'],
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
