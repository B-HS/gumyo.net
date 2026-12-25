import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { LOCALE_STORAGE_KEY } from '@shared/scan-cropper/constants/locale'
import { REPOSITORY_URL } from '@shared/scan-cropper/constants/site'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { ScanCropperHeader } from '@widgets/scan-cropper/site-header/site-header'

const renderHeader = (props: ComponentProps<typeof ScanCropperHeader> = {}) =>
    render(
        <ScanCropperProviders theme={null} initialLocale='ko'>
            <ScanCropperHeader {...props} />
        </ScanCropperProviders>,
    )

const pickLocale = async (name: string) => {
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '언어: 한국어' }), { key: 'Enter' }))
    await act(async () => fireEvent.click(screen.getByRole('menuitemradio', { name })))
}

beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/ko/pwa?a=1#b')
})
afterEach(() => {
    mock.restore()
    window.history.replaceState(null, '', '/')
})

describe('언어 칸', () => {
    test('다른 언어를 고르면 저장한 뒤 같은 화면의 그 언어 주소로 간다', async () => {
        const storedAtMove: (string | null)[] = []
        const assign = spyOn(window.location, 'assign').mockImplementation(() => {
            storedAtMove.push(localStorage.getItem(LOCALE_STORAGE_KEY))
        })
        renderHeader()
        await pickLocale('日本語')

        expect(assign.mock.calls).toEqual([['/ja/pwa?a=1#b']])
        expect(storedAtMove).toEqual(['ja'])
    })

    test('같은 언어를 고르면 저장하지도 옮기지도 않는다', async () => {
        const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
        renderHeader()
        await pickLocale('한국어')

        expect(assign).not.toHaveBeenCalled()
        expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull()
    })

    test('처리를 넘기면 그것만 부른다', async () => {
        const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
        const handleLocaleChange = mock()
        renderHeader({ onLocaleChange: handleLocaleChange })
        await pickLocale('English')

        expect(handleLocaleChange.mock.calls).toEqual([['en']])
        expect(assign).not.toHaveBeenCalled()
    })
})

test('이름 링크는 그 언어의 첫 화면으로 가고 누르기를 막을 수 있다', () => {
    renderHeader({ onBrandClick: (event) => event.preventDefault() })
    const brand = screen.getByRole('link', { name: 'Photo Scanner & Cropper' })
    const click = createEvent.click(brand)
    fireEvent(brand, click)

    expect(brand.getAttribute('href')).toBe('/ko')
    expect(click.defaultPrevented).toBe(true)
})

test('화면 전용 칸, 소스 링크, 언어 순서이고 소스 링크는 새 탭으로 연다', () => {
    renderHeader({ action: <button>사진 바꾸기</button> })
    const repository = screen.getByRole('link', { name: 'GitHub 저장소' })
    const cells = [screen.getByRole('button', { name: '사진 바꾸기' }), repository, screen.getByRole('button', { name: '언어: 한국어' })]

    expect([...(repository.parentElement?.children ?? [])]).toEqual(cells)
    expect([repository.getAttribute('href'), repository.getAttribute('target'), repository.getAttribute('rel')]).toEqual([
        REPOSITORY_URL,
        '_blank',
        'noopener noreferrer',
    ])
})
