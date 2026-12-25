import { expect, test } from 'bun:test'
import { getLocaleSwitchPath } from '@shared/scan-cropper/lib/get-locale-switch-path'

test.each([
    ['/ko/pwa', 'ko', 'ja', '/ja/pwa'],
    ['/ko/nope', 'ko', 'en', '/nope'],
    ['/ko', 'ko', 'en', '/'],
    ['/', 'en', 'ja', '/ja'],
    ['/pwa', 'en', 'ko', '/ko/pwa'],
    ['/korea', 'en', 'ko', '/ko/korea'],
    ['/korea', 'ko', 'ja', '/ja/korea'],
] as const)('%s 를 %s 에서 %s 로 바꾸면 %s 다', (pathname, locale, nextLocale, expected) => {
    expect(getLocaleSwitchPath(pathname, locale, nextLocale)).toBe(expected)
})
