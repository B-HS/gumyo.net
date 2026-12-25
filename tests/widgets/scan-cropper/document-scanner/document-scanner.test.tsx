import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import type { Locale } from '@shared/i18n/locale'
import { LOCALE_STORAGE_KEY } from '@shared/scan-cropper/constants/locale'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import type { LoadedImage } from '@shared/scan-cropper/lib/image.type'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { setUpFakeToast } from '@tests/support/fake-toast'

const createPhoto = (fileName: string): LoadedImage => ({ canvas: document.createElement('canvas'), width: 100, height: 80, fileName })
const loadImageFile = mock(async (file: File) => createPhoto(file.name))
mock.module('@shared/scan-cropper/lib/load-image-file', () => ({ loadImageFile }))

const { showError } = setUpFakeToast()
const { DocumentScanner } = await import('@widgets/scan-cropper/document-scanner/document-scanner')

const renderScanner = (initialLocale: Locale = 'ko') =>
    render(
        <ScanCropperProviders theme={null} initialLocale={initialLocale}>
            <DocumentScanner />
        </ScanCropperProviders>,
    )

const pickFile = async (name: string) => {
    const input = document.querySelector('[data-slot="file-picker-input"]')
    if (!input) throw new Error('파일 입력이 없다')
    await act(async () => fireEvent.change(input, { target: { files: [new File([''], name)] } }))
}

const dropFile = async (target: Element, name: string) => {
    const event = createEvent.drop(target, { dataTransfer: { types: ['Files'], files: [new File([''], name)] } })
    await act(async () => fireEvent(target, event))
    return event
}

const clickBrand = () => {
    const brand = screen.getByRole('link', { name: 'Photo Scanner & Cropper' })
    const event = createEvent.click(brand)
    fireEvent(brand, event)
    return event
}

const goHome = async () => {
    clickBrand()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '홈으로' })))
}

const pickLocale = async (current: string, name: string) => {
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: current }), { key: 'Enter' }))
    await act(async () => fireEvent.click(screen.getByRole('menuitemradio', { name })))
}

const isLeaveBlocked = () => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
}

beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/ko')
    loadImageFile.mockReset()
    loadImageFile.mockImplementation(async (file) => createPhoto(file.name))
})
afterEach(() => window.history.replaceState(null, '', '/'))

test('첫 화면에 업로드 없음 문구와 그 언어의 설치 안내 링크가 있다', () => {
    renderScanner()

    expect(screen.getByText('100% 브라우저 처리 · 업로드 없음')).toBeDefined()
    expect(screen.getByRole('link', { name: '앱 설치' }).getAttribute('href')).toBe('/ko/pwa')
})

describe('사진 불러오기', () => {
    test('드롭 칸 밖에 놓아도 열리고 편집 중에는 막기만 한다', async () => {
        renderScanner()
        await dropFile(screen.getByRole('heading', { level: 1 }), 'first.png')
        expect(screen.getByText('first.png')).toBeDefined()

        const event = await dropFile(screen.getByText('first.png'), 'second.png')
        expect(event.defaultPrevented).toBe(true)
        expect(loadImageFile).toHaveBeenCalledTimes(1)
    })

    test('연달아 고르면 마지막 파일만 남는다', async () => {
        const first = Promise.withResolvers<LoadedImage>()
        const second = Promise.withResolvers<LoadedImage>()
        loadImageFile.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
        renderScanner()
        await pickFile('first.png')
        await pickFile('second.png')
        await act(async () => second.resolve(createPhoto('second.png')))
        await act(async () => first.resolve(createPhoto('first.png')))

        expect(screen.getByText('second.png')).toBeDefined()
        expect(screen.queryByText('first.png')).toBeNull()
    })

    test('실패하면 종류에 맞는 알림을 띄우고 이전 사진을 둔다', async () => {
        renderScanner()
        await pickFile('first.png')
        loadImageFile.mockRejectedValueOnce(new ImageLoadError('too-large'))
        await pickFile('second.png')

        expect(showError.mock.calls).toEqual([['파일이 너무 큽니다. 40MB 이하 파일을 사용해 주세요.']])
        expect(screen.getByText('first.png')).toBeDefined()
        expect(screen.getByRole('button', { name: '사진 바꾸기' }).getAttribute('aria-busy')).toBeNull()
    })

    test('바꾸는 동안 이전 사진을 두고 버튼의 이름이 바뀐다', async () => {
        renderScanner()
        await pickFile('first.png')
        loadImageFile.mockReturnValueOnce(Promise.withResolvers<LoadedImage>().promise)
        await pickFile('second.png')

        expect(screen.getByRole('button', { name: '불러오는 중' }).getAttribute('aria-busy')).toBe('true')
        expect(screen.getByText('first.png')).toBeDefined()
    })
})

describe('편집 중에 떠나기', () => {
    test('사진이 있을 때만 새로고침과 이름 링크를 막는다', async () => {
        renderScanner()
        expect(isLeaveBlocked()).toBe(false)
        expect(clickBrand().defaultPrevented).toBe(false)
        expect(screen.queryByRole('alertdialog')).toBeNull()

        await pickFile('first.png')
        expect(isLeaveBlocked()).toBe(true)
        expect(clickBrand().defaultPrevented).toBe(true)

        await act(async () => fireEvent.click(screen.getByRole('button', { name: '계속 편집' })))
        expect(screen.getByText('first.png')).toBeDefined()
    })

    test('언어를 바꿔도 이동하지 않고, 홈으로 가면 주소가 그 언어로 바뀐다', async () => {
        const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
        renderScanner()
        await pickFile('first.png')
        await pickLocale('언어: 한국어', 'English')

        expect(assign).not.toHaveBeenCalled()
        expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
        expect(screen.getByText('first.png')).toBeDefined()
        expect(window.location.pathname).toBe('/ko')

        clickBrand()
        await act(async () => fireEvent.click(document.querySelector('[data-slot="confirm-dialog-action"]') ?? document.body))
        expect(window.location.pathname).toBe('/')
        expect(screen.queryByText('first.png')).toBeNull()
        expect(isLeaveBlocked()).toBe(false)
        assign.mockRestore()
    })

    test('불러오는 중에 홈으로 가면 늦게 끝난 사진을 열지 않는다', async () => {
        renderScanner()
        await pickFile('first.png')
        const second = Promise.withResolvers<LoadedImage>()
        loadImageFile.mockReturnValueOnce(second.promise)
        await pickFile('second.png')
        await goHome()
        await act(async () => second.resolve(createPhoto('second.png')))

        expect(screen.getByRole('button', { name: '사진 선택' })).toBeDefined()
    })
})

test('고른 보정은 사진을 바꾸거나 홈으로 가도 남는다', async () => {
    const isBlackAndWhite = () => screen.getByRole('radio', { name: '흑백' }).getAttribute('aria-checked')
    renderScanner()
    await pickFile('first.png')
    fireEvent.click(screen.getByRole('radio', { name: '흑백' }))
    await pickFile('second.png')
    expect(isBlackAndWhite()).toBe('true')

    await goHome()
    await pickFile('third.png')
    expect(isBlackAndWhite()).toBe('true')
})
