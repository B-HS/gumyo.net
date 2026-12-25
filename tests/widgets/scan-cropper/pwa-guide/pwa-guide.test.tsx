import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { Locale } from '@shared/i18n/locale'
import { LOCALE_STORAGE_KEY } from '@shared/scan-cropper/constants/locale'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { PwaGuide } from '@widgets/scan-cropper/pwa-guide/pwa-guide'

const HOME_PATHS = [
    ['ko', '/ko'],
    ['ja', '/ja'],
    ['en', '/'],
] as const satisfies [Locale, string][]

const renderGuide = (locale: Locale) =>
    render(
        <ScanCropperProviders theme={null} initialLocale={locale}>
            <PwaGuide />
        </ScanCropperProviders>,
    )

beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/ko/pwa')
})
afterEach(() => {
    mock.restore()
    window.history.replaceState(null, '', '/')
})

test('영어를 고르면 저장한 뒤 영어 설치 안내로 간다', async () => {
    const storedAtMove: (string | null)[] = []
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {
        storedAtMove.push(localStorage.getItem(LOCALE_STORAGE_KEY))
    })
    renderGuide('ko')
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '언어: 한국어' }), { key: 'Enter' }))
    await act(async () => fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' })))

    expect(assign.mock.calls).toEqual([['/pwa']])
    expect(storedAtMove).toEqual(['en'])
})

test.each(HOME_PATHS)('%s 화면의 스캐너 링크는 모두 %s 로 간다', (locale, homePath) => {
    renderGuide(locale)
    const { open, back } = SCAN_CROPPER_CATALOGS[locale].pwa
    const links = [...screen.getAllByRole('link', { name: open }), screen.getByRole('link', { name: back })]

    expect(links.map((link) => link.getAttribute('href'))).toEqual([homePath, homePath, homePath])
})

test('기기마다 단계 세 개와 주석이 있고 안내 세 칸, 화면 그림, 갱신일이 있다', () => {
    renderGuide('ko')
    const { pwa } = SCAN_CROPPER_CATALOGS.ko
    const devices = within(screen.getByRole('region', { name: pwa.installTitle }))

    expect(devices.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)).toEqual([
        pwa.ios.title,
        pwa.android.title,
        pwa.desktop.title,
    ])
    for (const { step1, step2, step3, note } of [pwa.ios, pwa.android, pwa.desktop]) {
        const steps = devices.getByText(step1).closest('ol')
        expect([...(steps?.children ?? [])].map(({ textContent }) => textContent)).toEqual([`1${step1}`, `2${step2}`, `3${step3}`])
        expect(devices.getByText(note)).toBeDefined()
    }
    for (const { title, body } of [pwa.offline, pwa.privacy, pwa.photos]) {
        expect(screen.getByRole('heading', { level: 2, name: title })).toBeDefined()
        expect(screen.getByText(body)).toBeDefined()
    }
    expect(screen.getByRole('img', { name: pwa.screenshotAlt }).getAttribute('src')).toBe('/screenshots/home-mobile.png')
    expect(screen.getByText('2026년 12월 1일 업데이트')).toBeDefined()
    expect(screen.getByText(pwa.note)).toBeDefined()
})
