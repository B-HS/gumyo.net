import { beforeEach, describe, expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useQueryClient } from '@tanstack/react-query'
import type { FC } from 'react'
import { toast } from 'sonner'
import { useSharpeningLocale } from '@sharpening/core/lib/locale'
import { DEFAULT_SITE_THEME, type SiteTheme } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'

const DARK_THEME: SiteTheme = { storageKey: 'site-providers-test', defaultTheme: 'dark' }

const readTheme = () => document.documentElement.getAttribute('data-theme')
const pressThemeHotkey = () => act(() => fireEvent.keyDown(window, { key: 'd' }))

const QueryProbe: FC = () => <p>{String(useQueryClient() !== undefined)}</p>
const LocaleProbe: FC = () => <p>{useSharpeningLocale()}</p>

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
        const steps = Array.from({ length: 3 }, () => {
            pressThemeHotkey()
            return [localStorage.getItem(DARK_THEME.storageKey), readTheme()]
        })
        expect(steps).toEqual([
            ['system', 'light'],
            ['light', 'light'],
            ['dark', 'dark'],
        ])
        expect(localStorage.getItem(DEFAULT_SITE_THEME.storageKey)).toBeNull()
    })

    test('입력하는 동안에는 단축키로 테마가 바뀌지 않는다', () => {
        render(
            <SiteProviders theme={{ ...DARK_THEME, hasHotkey: true }}>
                <input aria-label='검색어' />
            </SiteProviders>,
        )
        fireEvent.keyDown(screen.getByRole('textbox'), { key: 'd' })

        expect(localStorage.getItem(DARK_THEME.storageKey)).toBeNull()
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

    test('알림은 위 가운데에 뜨고 인쇄에서 숨으며 사이트의 언어로 이름을 붙인다', async () => {
        render(
            <SiteProviders
                theme={null}
                toaster={{}}
                sharpening={{ locale: 'ja', labels: { toaster: { containerAriaLabel: '通知', close: '閉じる' } } }}>
                <LocaleProbe />
            </SiteProviders>,
        )
        act(() => {
            toast('保存しました')
        })
        await screen.findByText('保存しました')
        const list = document.querySelector('[data-sonner-toaster]')

        expect([list?.getAttribute('data-y-position'), list?.getAttribute('data-x-position')]).toEqual(['top', 'center'])
        expect(list?.classList.contains('print:hidden')).toBe(true)
        expect(screen.getByRole('button', { name: '閉じる' })).toBeDefined()
        expect(screen.getByText('ja')).toBeDefined()
    })

    test('사이트가 넘긴 알림의 자리를 덮지 않는다', async () => {
        render(<SiteProviders theme={null} toaster={{ position: 'bottom-right' }} />)
        act(() => {
            toast('알림')
        })
        await screen.findByText('알림')

        expect(document.querySelector('[data-sonner-toaster]')?.getAttribute('data-y-position')).toBe('bottom')
    })
})
