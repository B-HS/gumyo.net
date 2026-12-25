import { describe, expect, mock, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import * as navigation from 'next/navigation'
import type { FC, PropsWithChildren } from 'react'
import type { Locale } from '@shared/i18n/locale'

const usePathname = mock(() => '/')

mock.module('next/navigation', () => ({ ...navigation, usePathname }))

const { useSitePathname } = await import('@shared/hooks/use-site-pathname')
const { usePathname: useLocalizedPathname } = await import('@shared/i18n/navigation')

const createWrapper = (locale: Locale) => {
    const Wrapper: FC<PropsWithChildren> = ({ children }) => <NextIntlClientProvider locale={locale}>{children}</NextIntlClientProvider>
    return Wrapper
}

const readPathname = (pathname: string) => {
    usePathname.mockReturnValue(pathname)
    return renderHook(useSitePathname).result.current
}

const readLocalizedPathname = (pathname: string, locale: Locale) => {
    usePathname.mockReturnValue(pathname)
    return renderHook(useLocalizedPathname, { wrapper: createWrapper(locale) }).result.current
}

describe('useSitePathname', () => {
    test.each([
        ['/sites/blog/article/1', '/article/1'],
        ['/sites/blog', '/'],
        ['/sites/resume/ko', '/ko'],
        ['/sites/scan-cropper/en/pwa', '/pwa'],
        ['/sites/scan-cropper/en', '/'],
        ['/sites/scan-cropper/ko/pwa', '/ko/pwa'],
        ['/sites/scan-cropper/english', '/english'],
        ['/sites/trip/ko/boards', '/boards'],
        ['/sites/trip/ja/boards', '/ja/boards'],
        ['/ko/pwa', '/ko/pwa'],
        ['/article/1', '/article/1'],
        ['/', '/'],
        ['/sitesmap/blog', '/sitesmap/blog'],
        ['/article/sites/blog', '/article/sites/blog'],
    ])('%s 는 %s 다', (pathname, expected) => {
        expect(readPathname(pathname)).toBe(expected)
    })
})

describe('언어 경로가 있는 사이트의 usePathname', () => {
    test.each([
        ['/sites/trip/ko/boards', '/boards', 'ko', '/boards'],
        ['/sites/trip/ko', '/', 'ko', '/'],
        ['/sites/trip/ja/boards', '/ja/boards', 'ja', '/boards'],
        ['/sites/iidx-rank/en', '/en', 'en', '/'],
        ['/sites/trip/en/english', '/en/english', 'en', '/english'],
    ] as const)('서버의 %s 와 브라우저의 %s 가 같다', (internal, external, locale, expected) => {
        expect(readLocalizedPathname(internal, locale)).toBe(expected)
        expect(readLocalizedPathname(external, locale)).toBe(expected)
    })
})
