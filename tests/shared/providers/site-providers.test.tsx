import { beforeEach, describe, expect, test } from 'bun:test'
import { act, fireEvent, render } from '@testing-library/react'
import { useQueryClient } from '@tanstack/react-query'
import type { FC } from 'react'
import { DEFAULT_SITE_THEME, type SiteTheme } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'

const DARK_THEME: SiteTheme = { storageKey: 'site-providers-test', defaultTheme: 'dark' }

const readTheme = () => document.documentElement.getAttribute('data-theme')
const pressThemeHotkey = () => act(() => fireEvent.keyDown(window, { key: 'd' }))

const QueryProbe: FC = () => <p>{String(useQueryClient() !== undefined)}</p>

beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
})

describe('SiteProviders', () => {
    test('저장한 값이 없으면 사이트의 기본 테마를 쓴다', () => {
        render(<SiteProviders theme={DARK_THEME} />)

        expect(readTheme()).toBe('dark')
    })

    test('단축키를 켠 사이트에서만 테마가 바뀌고 사이트의 키에 저장한다', () => {
        const { rerender } = render(<SiteProviders theme={DARK_THEME} />)
        pressThemeHotkey()
        expect(readTheme()).toBe('dark')

        rerender(<SiteProviders theme={{ ...DARK_THEME, hasHotkey: true }} />)
        pressThemeHotkey()
        expect(readTheme()).toBe('light')
        expect(localStorage.getItem(DARK_THEME.storageKey)).toBe('light')
        expect(localStorage.getItem(DEFAULT_SITE_THEME.storageKey)).toBeNull()
    })

    test('테마가 없는 사이트의 html 은 건드리지 않는다', () => {
        render(<SiteProviders theme={null}>본문</SiteProviders>)

        expect(readTheme()).toBeNull()
    })

    test('조회를 켜면 QueryClient 를 쓸 수 있다', () => {
        const { getByText } = render(
            <SiteProviders theme={null} hasQuery>
                <QueryProbe />
            </SiteProviders>,
        )

        expect(getByText('true')).toBeDefined()
    })
})
