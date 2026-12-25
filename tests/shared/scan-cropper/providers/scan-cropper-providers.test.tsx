import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { toast } from 'sonner'
import type { Locale } from '@shared/i18n/locale'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { LOCALE_STORAGE_KEY } from '@shared/scan-cropper/constants/locale'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'

const LocaleButton: FC = () => {
    const setLocale = useSetLocale()
    return <button onClick={() => setLocale('ja')}>日本語</button>
}

const renderAt = (path: string, initialLocale: Locale) => {
    window.history.replaceState(null, '', path)
    const replace = spyOn(window.location, 'replace').mockImplementation(() => {})
    render(
        <ScanCropperProviders theme={null} initialLocale={initialLocale}>
            <LocaleButton />
        </ScanCropperProviders>,
    )
    const calls = replace.mock.calls.map(([url]) => url)
    replace.mockRestore()
    return calls
}

beforeEach(() => localStorage.clear())
afterEach(() => window.history.replaceState(null, '', '/'))

describe('저장된 언어', () => {
    test.each([
        ['/pwa?x=1#top', 'ko', '/ko/pwa?x=1#top'],
        ['/', 'ja', '/ja'],
    ])('%s 를 열면 %s 의 같은 화면으로 옮긴다', (path, stored, expected) => {
        localStorage.setItem(LOCALE_STORAGE_KEY, stored)

        expect(renderAt(path, 'en')).toEqual([expected])
    })

    test.each(['en', 'fr'])('저장된 값이 %s 면 옮기지 않는다', (stored) => {
        localStorage.setItem(LOCALE_STORAGE_KEY, stored)

        expect(renderAt('/pwa', 'en')).toEqual([])
    })

    test('언어가 있는 주소에서는 옮기지 않는다', () => {
        localStorage.setItem(LOCALE_STORAGE_KEY, 'ja')

        expect(renderAt('/ko/pwa', 'ko')).toEqual([])
    })

    test('저장소가 막히면 옮기지 않는다', () => {
        localStorage.setItem(LOCALE_STORAGE_KEY, 'ko')
        const storage = window.localStorage
        const getStorage = mock(() => {
            throw new Error('blocked')
        })
        Object.defineProperty(window, 'localStorage', { configurable: true, get: getStorage })
        const calls = renderAt('/pwa', 'en')
        Object.defineProperty(window, 'localStorage', { configurable: true, get: () => storage })

        expect(getStorage).toHaveBeenCalled()
        expect(calls).toEqual([])
    })
})

test('언어를 바꾸면 저장하고 알림 영역의 이름도 바뀐다', async () => {
    renderAt('/', 'en')
    act(() => {
        toast('saved')
    })
    await screen.findByText('saved')
    expect(screen.getByRole('region', { name: /^Notifications/ })).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: '日本語' }))

    expect(screen.getByRole('region', { name: /^通知/ })).toBeDefined()
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ja')
})
