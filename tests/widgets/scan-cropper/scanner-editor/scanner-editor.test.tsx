import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState, type FC } from 'react'
import type { ScanMode } from '@shared/scan-cropper/constants/scanner'
import type { LoadedImage } from '@shared/scan-cropper/lib/image.type'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showError } = setUpFakeToast()
const { ScannerEditor } = await import('@widgets/scan-cropper/scanner-editor/scanner-editor')

const PHOTO_SIZE = { width: 100, height: 80 }
const originalResizeObserver = globalThis.ResizeObserver

class ImmediateResizeObserver {
    callback: () => void

    constructor(callback: () => void) {
        this.callback = callback
    }

    observe() {
        this.callback()
    }

    unobserve() {}

    disconnect() {}
}

const createPhoto = (fileName: string, size = PHOTO_SIZE): LoadedImage => {
    const canvas = document.createElement('canvas')
    const image = { ...size, data: new Uint8ClampedArray(size.width * size.height * 4).fill(255) }
    Object.defineProperty(canvas, 'getContext', { value: () => ({ getImageData: () => image }) })
    return { canvas, fileName, ...size }
}

const FIRST_PHOTO = createPhoto('first.png')
const SECOND_PHOTO = createPhoto('second.png')

const Harness: FC<{ photo: LoadedImage; isPhotoLoading?: boolean }> = ({ photo, isPhotoLoading = false }) => {
    const [mode, setMode] = useState<ScanMode>('color')

    return (
        <ScanCropperProviders theme={null} initialLocale='ko'>
            <ScannerEditor photo={photo} isPhotoLoading={isPhotoLoading} mode={mode} onModeChange={setMode} />
        </ScanCropperProviders>
    )
}

const getScanButton = () => screen.getAllByRole('button', { name: /^(다시 )?스캔$/ })[0]
const getScanLabel = () => getScanButton().getAttribute('aria-label')
const getMode = (name: string) => screen.getByRole('radio', { name })
const hasResult = (mode: string) => screen.queryAllByText((_, element) => element?.textContent?.startsWith(`${mode} · `) ?? false).length > 0
const hasStatus = (text: string) => screen.getAllByRole('status').some(({ textContent }) => textContent === text)

const waitForScan = () => waitFor(() => expect(getScanButton().getAttribute('aria-busy')).toBeNull())

const scan = async () => {
    fireEvent.click(getScanButton())
    expect(getScanButton().getAttribute('aria-busy')).toBe('true')
    await waitForScan()
}

const nudgeFirstCorner = () => {
    const canvas = screen.getByRole('application')
    act(() => canvas.focus())
    fireEvent.keyDown(canvas, { key: 'ArrowRight' })
}

beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/ko')
    Object.assign(globalThis, { ResizeObserver: ImmediateResizeObserver })
    Object.defineProperty(HTMLDivElement.prototype, 'clientWidth', { configurable: true, value: PHOTO_SIZE.width })
})

afterAll(() => {
    window.history.replaceState(null, '', '/')
    Object.assign(globalThis, { ResizeObserver: originalResizeObserver })
    Reflect.deleteProperty(HTMLDivElement.prototype, 'clientWidth')
})

describe('보정', () => {
    test('결과가 없으면 고르기만 하고, 결과가 있으면 그 보정으로 다시 스캔한다', async () => {
        render(<Harness photo={FIRST_PHOTO} />)
        fireEvent.click(getMode('그레이'))
        expect(getMode('그레이').getAttribute('aria-checked')).toBe('true')
        expect(getScanButton().getAttribute('aria-busy')).toBeNull()

        await scan()
        expect(hasResult('그레이')).toBe(true)

        fireEvent.click(getMode('흑백'))
        await waitForScan()
        expect(hasResult('흑백')).toBe(true)
        expect(getScanLabel()).toBe('스캔')
    })

    test('스캔 중에 고른 보정은 무시하고 초점은 그대로 둔다', async () => {
        render(<Harness photo={FIRST_PHOTO} />)
        fireEvent.click(getScanButton())
        const grayscale = getMode('그레이')
        act(() => grayscale.focus())
        fireEvent.click(grayscale)

        expect(getMode('컬러').getAttribute('aria-checked')).toBe('true')
        expect(document.activeElement).toBe(grayscale)
        await waitForScan()
        expect(hasResult('컬러')).toBe(true)
    })
})

test('스캔하는 동안 스캔 칸의 이름과 초점이 남는다', async () => {
    render(<Harness photo={FIRST_PHOTO} />)
    const button = getScanButton()
    act(() => button.focus())
    fireEvent.click(button)

    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-label')).toBe('스캔')
    await waitForScan()
    expect(document.activeElement).toBe(button)
})

test('꼭짓점을 옮기면 다시 스캔으로 바뀌고 초기화하면 돌아온다', async () => {
    render(<Harness photo={FIRST_PHOTO} />)
    nudgeFirstCorner()
    expect(getScanLabel()).toBe('스캔')
    fireEvent.click(screen.getByRole('button', { name: '초기화' }))

    await scan()
    nudgeFirstCorner()
    expect(getScanLabel()).toBe('다시 스캔')

    fireEvent.click(screen.getByRole('button', { name: '초기화' }))
    expect(getScanLabel()).toBe('스캔')
})

test('스캔하지 못하면 까닭을 알리고 이전 결과를 둔다', async () => {
    const { rerender } = render(<Harness photo={createPhoto('tiny.png', { width: 4, height: 4 })} />)
    await scan()
    expect(showError.mock.calls).toEqual([['선택 영역이 너무 작습니다. 꼭짓점을 넓혀 주세요.']])
    expect(hasResult('컬러')).toBe(false)

    rerender(<Harness photo={FIRST_PHOTO} />)
    await scan()
    expect(hasResult('컬러')).toBe(true)
})

describe('사진 바꾸기', () => {
    test('꼭짓점과 결과만 처음으로 가고 보정은 남는다', async () => {
        const { rerender } = render(<Harness photo={FIRST_PHOTO} />)
        fireEvent.click(getMode('흑백'))
        await scan()
        nudgeFirstCorner()
        expect(hasStatus('꼭짓점 4개 중 1번: 6, 5')).toBe(true)

        rerender(<Harness photo={SECOND_PHOTO} />)
        expect(hasStatus('꼭짓점 4개 중 1번: 5, 5')).toBe(true)
        expect(hasResult('흑백')).toBe(false)
        expect(getMode('흑백').getAttribute('aria-checked')).toBe('true')
        expect(getScanLabel()).toBe('스캔')
    })

    test('스캔 중에 바뀌면 이전 사진의 결과를 버린다', async () => {
        const { rerender } = render(<Harness photo={FIRST_PHOTO} />)
        fireEvent.click(getScanButton())
        rerender(<Harness photo={SECOND_PHOTO} />)
        expect(getScanButton().getAttribute('aria-busy')).toBeNull()

        await act(() => Bun.sleep(60))
        expect(hasResult('컬러')).toBe(false)
    })

    test('준비하는 동안 안내 줄에서 알리고 스캔을 막는다', () => {
        const { rerender } = render(<Harness photo={FIRST_PHOTO} />)
        expect(hasStatus('사진 준비 중')).toBe(false)

        rerender(<Harness photo={FIRST_PHOTO} isPhotoLoading />)
        expect(hasStatus('사진 준비 중')).toBe(true)
        expect(screen.queryByText(/각 핸들을/)).toBeNull()
        expect(getScanLabel()).toBe('스캔')
        expect(getScanButton().getAttribute('aria-disabled')).toBe('true')

        rerender(<Harness photo={FIRST_PHOTO} />)
        expect(hasStatus('사진 준비 중')).toBe(false)
        expect(screen.getByText(/각 핸들을/)).toBeDefined()
    })
})
