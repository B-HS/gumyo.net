import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import * as navigation from 'next/navigation'
import { type FC, type PropsWithChildren, startTransition } from 'react'
import type { Locale } from '@shared/i18n/locale'

const replace = mock()
const usePathname = mock(() => '/')

mock.module('next/navigation', () => ({ ...navigation, usePathname, useRouter: () => ({ replace }) }))

const { useSwitchLocale } = await import('@shared/i18n/use-switch-locale')

const renderSwitch = (address: string, locale: Locale) => {
    window.history.replaceState(null, '', address)
    usePathname.mockReturnValue(window.location.pathname)
    const Wrapper: FC<PropsWithChildren> = ({ children }) => <NextIntlClientProvider locale={locale}>{children}</NextIntlClientProvider>
    return renderHook(useSwitchLocale, { wrapper: Wrapper }).result
}

beforeEach(() => {
    replace.mockReset()
})

describe('useSwitchLocale', () => {
    test.each([
        { address: '/', from: 'ko', to: 'ja', expected: '/ja' },
        { address: '/boards/free', from: 'ko', to: 'en', expected: '/en/boards/free' },
        { address: '/ja/boards/free', from: 'ja', to: 'en', expected: '/en/boards/free' },
        { address: '/en/boards?q=a%20b&page=2', from: 'en', to: 'ja', expected: '/ja/boards?q=a+b&page=2' },
        { address: '/en/boards?tag=1&q=a&tag=2', from: 'en', to: 'ja', expected: '/ja/boards?tag=1&tag=2&q=a' },
        { address: '/en/u/%ED%99%8D', from: 'en', to: 'ja', expected: '/ja/u/%ED%99%8D' },
    ] as const)('$address 를 $to 로 바꾸면 $expected 다', ({ address, from, to, expected }) => {
        const result = renderSwitch(address, from)

        act(() => result.current.switchLocale(to))

        expect(replace.mock.calls).toEqual([[expected]])
    })

    test('바꾼 언어를 NEXT_LOCALE 쿠키에 남겨 다시 열어도 그 언어다', () => {
        const result = renderSwitch('/ja/boards', 'ja')

        act(() => result.current.switchLocale('ko'))

        expect(document.cookie).toContain('NEXT_LOCALE=ko')
    })

    test('이동이 끝날 때까지 대기 상태다', async () => {
        const { promise, resolve } = Promise.withResolvers<void>()
        replace.mockImplementation(() => startTransition(() => promise))
        const result = renderSwitch('/boards', 'ko')
        expect(result.current.isPending).toBe(false)

        act(() => result.current.switchLocale('en'))
        expect(result.current.isPending).toBe(true)

        await act(async () => resolve())
        expect(result.current.isPending).toBe(false)
    })
})
