import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import type { FC, PropsWithChildren } from 'react'
import { DEFAULT_SITE_THEME, type SiteTheme } from '@shared/constants/site-theme'
import { type ThemeMode, useThemeCycle } from '@shared/hooks/use-theme-cycle'
import { SiteProviders } from '@shared/providers/site-providers.client'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const THREE_MODES = ['system', 'light', 'dark'] as const satisfies readonly ThemeMode[]
const TWO_MODES = ['light', 'dark'] as const satisfies readonly ThemeMode[]

const readMedia = window.matchMedia.bind(window)
const matchMedia = spyOn(window, 'matchMedia')

const setSystemDark = (isDark: boolean) =>
    matchMedia.mockImplementation((query) => {
        const list = readMedia(query)
        if (query === DARK_QUERY) Object.defineProperty(list, 'matches', { value: isDark })
        return list
    })

const renderCycle = (modes: readonly ThemeMode[], theme: SiteTheme = DEFAULT_SITE_THEME) => {
    const Wrapper: FC<PropsWithChildren> = ({ children }) => <SiteProviders theme={theme}>{children}</SiteProviders>
    return renderHook(() => useThemeCycle(modes), { wrapper: Wrapper })
}

beforeEach(() => {
    localStorage.clear()
    setSystemDark(false)
})

afterEach(() => {
    matchMedia.mockReset()
})

describe('useThemeCycle', () => {
    test('세 단계를 순서대로 돌고 고른 값을 저장한다', () => {
        const { result } = renderCycle(THREE_MODES)
        const steps = THREE_MODES.map(() => {
            const { currentMode, nextMode, cycleTheme } = result.current
            act(cycleTheme)
            return [currentMode, nextMode, localStorage.getItem(DEFAULT_SITE_THEME.storageKey)]
        })

        expect(steps).toEqual([
            ['system', 'light', 'light'],
            ['light', 'dark', 'dark'],
            ['dark', 'system', 'system'],
        ])
        expect(result.current.currentMode).toBe('system')
    })

    test.each([
        { isDark: true, currentMode: 'dark', nextMode: 'light' },
        { isDark: false, currentMode: 'light', nextMode: 'dark' },
    ])('단계에 system 이 없으면 지금 보이는 밝기의 반대로 바꾼다: %p', ({ isDark, currentMode, nextMode }) => {
        setSystemDark(isDark)
        const { result } = renderCycle(TWO_MODES)
        expect(result.current).toMatchObject({ currentMode, nextMode })

        act(result.current.cycleTheme)

        expect(document.documentElement.getAttribute('data-theme')).toBe(nextMode)
    })

    test('사이트의 기본 테마와 저장 키를 따른다', () => {
        const theme: SiteTheme = { storageKey: 'use-theme-cycle-test', defaultTheme: 'dark' }
        const { result } = renderCycle(TWO_MODES, theme)
        expect(result.current.currentMode).toBe('dark')

        act(result.current.cycleTheme)

        expect(localStorage.getItem(theme.storageKey)).toBe('light')
    })

    test('모르는 값이 저장돼 있으면 첫 단계로 본다', () => {
        localStorage.setItem(DEFAULT_SITE_THEME.storageKey, 'sepia')

        expect(renderCycle(THREE_MODES).result.current).toMatchObject({ currentMode: 'system', nextMode: 'light' })
    })

    test('hydration 이 끝나야 테마를 그릴 수 있다고 알린다', () => {
        const values: boolean[] = []
        renderHook(() => values.push(useThemeCycle(THREE_MODES).isHydrated), { hydrate: true })

        expect(values).toEqual([false, true])
    })
})
