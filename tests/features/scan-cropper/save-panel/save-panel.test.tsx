import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { ScanResult } from '@shared/scan-cropper/lib/image.type'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { setUpFakeToast } from '@tests/support/fake-toast'

let shareCapability = { isSupported: false, isMobile: false }
mock.module('@shared/scan-cropper/hooks/use-share-capability', () => ({ useShareCapability: () => shareCapability }))

const { showError, showSuccess } = setUpFakeToast()
const { SavePanel } = await import('@features/scan-cropper/save-panel/save-panel')

const RESULT: ScanResult = { image: { width: 400, height: 200, data: new Uint8ClampedArray(400 * 200 * 4) }, mode: 'color', version: 1 }
const share = mock(async () => {})
let encoded: Blob | null = null

const getContext = spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const names = ['clearRect', 'save', 'restore', 'scale', 'translate', 'rotate', 'putImageData', 'fillRect', 'drawImage']
    const methods = Object.fromEntries(names.map((name) => [name, () => {}]))
    const getImageData = (_x: number, _y: number, width: number, height: number) => new ImageData(width, height)
    return Object.assign(methods, { getImageData }) as never
})
const openDownload = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
const toBlob = spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(encoded))

beforeEach(() => {
    window.history.replaceState(null, '', '/ko')
    localStorage.clear()
    encoded = new Blob(['x'.repeat(2048)])
    shareCapability = { isSupported: false, isMobile: false }
    share.mockReset()
    Object.defineProperty(navigator, 'share', { configurable: true, value: share })
})
afterAll(() => {
    getContext.mockRestore()
    toBlob.mockRestore()
    openDownload.mockRestore()
    Reflect.deleteProperty(navigator, 'share')
    window.history.replaceState(null, '', '/')
})

const createPanel = (props: Partial<ComponentProps<typeof SavePanel>> = {}) => (
    <ScanCropperProviders theme={null} initialLocale='ko'>
        <SavePanel
            result={RESULT}
            sourceFileName='receipt.png'
            isScanning={false}
            isPhotoLoading={false}
            isStale={false}
            onScan={() => {}}
            {...props}
        />
    </ScanCropperProviders>
)

const getAdvanced = () => screen.getByRole('button', { name: '고급 설정' })
const getDots = (element: HTMLElement) => element.querySelectorAll('[data-slot="changed-dot"]').length
const openTab = (name: string) => act(async () => void fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 }))
const getResolution = () => within(screen.getByRole('radiogroup', { name: '해상도' }))
const getSaveButton = () => screen.getByRole('button', { name: /로 저장$/ })
const waitForFile = () => waitFor(() => expect(getSaveButton().getAttribute('aria-busy')).toBeNull())

test('결과가 없으면 스캔 버튼을 보이고 저장 설정을 막는다', () => {
    const handleScan = mock()
    render(createPanel({ result: null, onScan: handleScan }))
    fireEvent.click(screen.getByRole('button', { name: '스캔' }))

    expect(handleScan).toHaveBeenCalledTimes(1)
    expect(screen.getAllByRole('radio').every((radio) => radio.hasAttribute('disabled'))).toBe(true)
    expect(getSaveButton().hasAttribute('disabled')).toBe(true)
})

test('품질은 JPG 에서만 보인다', () => {
    render(createPanel())
    expect(screen.queryByRole('slider', { name: '품질' })).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: 'JPG' }))
    expect(screen.getByRole('slider', { name: '품질' }).getAttribute('aria-valuenow')).toBe('92')
})

test('낡은 결과에만 다시 스캔하라는 안내가 있다', () => {
    const { rerender } = render(createPanel())
    expect(screen.getByText('최신')).toBeDefined()
    expect(screen.queryByText(/꼭짓점이 변경되었습니다/)).toBeNull()

    rerender(createPanel({ isStale: true }))
    expect(screen.getByText('변경됨')).toBeDefined()
    expect(screen.getByText(/꼭짓점이 변경되었습니다/)).toBeDefined()
})

describe('고급 설정', () => {
    test('해상도를 고르면 너비 직접 지정과 그 표시가 없어진다', async () => {
        render(createPanel())
        fireEvent.click(getAdvanced())
        await openTab('출력')
        const width = screen.getByRole<HTMLInputElement>('spinbutton', { name: '너비 직접 지정' })
        fireEvent.change(width, { target: { value: '100' } })
        expect(screen.getAllByText('너비 직접 지정')).toHaveLength(2)
        expect(screen.getAllByText('100 × 50')).toHaveLength(2)

        fireEvent.click(getResolution().getByRole('radio', { name: '50%' }))
        expect(width.value).toBe('')
        expect(screen.getAllByText('너비 직접 지정')).toHaveLength(1)
        expect(screen.getAllByText('200 × 100')).toHaveLength(2)
    })

    test('접어도 바뀐 표시가 남고 전체 초기화로 없어진다', async () => {
        render(createPanel())
        expect(getDots(getAdvanced())).toBe(0)
        fireEvent.click(getAdvanced())
        await openTab('출력')
        fireEvent.click(screen.getByRole('radio', { name: '90°' }))
        fireEvent.click(getAdvanced())
        expect(screen.queryByRole('tablist')).toBeNull()
        expect(getDots(getAdvanced())).toBe(1)

        fireEvent.click(getAdvanced())
        expect(screen.getByRole('radio', { name: '90°' }).getAttribute('aria-checked')).toBe('true')
        fireEvent.click(screen.getByRole('button', { name: '전체 초기화' }))
        expect(getDots(getAdvanced())).toBe(0)
        expect(screen.getByRole('radio', { name: '0°' }).getAttribute('aria-checked')).toBe('true')
    })

    test('탭 초기화는 그 탭만 되돌린다', async () => {
        render(createPanel())
        fireEvent.click(getAdvanced())
        fireEvent.keyDown(screen.getByRole('slider', { name: '대비' }), { key: 'ArrowRight' })
        await openTab('색')
        fireEvent.keyDown(screen.getByRole('slider', { name: '채도' }), { key: 'ArrowRight' })
        expect(getDots(screen.getByRole('tablist'))).toBe(2)

        fireEvent.click(screen.getByRole('button', { name: '탭 초기화' }))
        expect(getDots(screen.getByRole('tab', { name: '색' }))).toBe(0)
        expect(getDots(screen.getByRole('tab', { name: '빛' }))).toBe(1)
    })

    test('방향키로 다음 탭으로 옮긴다', async () => {
        render(createPanel())
        fireEvent.click(getAdvanced())
        const light = screen.getByRole('tab', { name: '빛' })
        act(() => light.focus())
        fireEvent.keyDown(light, { key: 'ArrowRight' })

        await waitFor(() => expect(screen.getByRole('tab', { name: '색' }).getAttribute('aria-selected')).toBe('true'))
        expect(document.activeElement).toBe(screen.getByRole('tab', { name: '색' }))
    })
})

describe('저장과 공유', () => {
    test('입력한 이름으로 저장하고 사진이 바뀌면 이름을 비운다', async () => {
        const { rerender } = render(createPanel())
        fireEvent.click(getAdvanced())
        await openTab('출력')
        fireEvent.change(screen.getByRole('textbox', { name: '파일 이름' }), { target: { value: '영수증' } })
        await waitForFile()
        expect(screen.getByText('2.0')).toBeDefined()
        fireEvent.click(getSaveButton())

        rerender(createPanel({ sourceFileName: 'second.png' }))
        expect(screen.getByRole<HTMLInputElement>('textbox', { name: '파일 이름' }).value).toBe('')
        fireEvent.click(getSaveButton())
        expect(showSuccess.mock.calls.map(([, options]) => options)).toEqual([{ description: '영수증.png' }, { description: 'second-scan.png' }])
    })

    test('파일을 만들지 못하면 오류로 알리고 저장을 막는다', async () => {
        encoded = null
        render(createPanel())

        expect((await screen.findByRole('alert')).textContent).toContain('파일을 준비하지 못했습니다')
        expect(getSaveButton().hasAttribute('disabled')).toBe(true)
    })

    test('공유를 취소하면 조용하고 실패하면 알린다', async () => {
        shareCapability = { isSupported: true, isMobile: false }
        render(createPanel())
        await waitForFile()
        share.mockRejectedValueOnce(Object.assign(new Error(), { name: 'AbortError' }))
        await act(async () => void fireEvent.click(screen.getByRole('button', { name: '공유' })))
        expect(share).toHaveBeenCalledTimes(1)
        expect(showError).not.toHaveBeenCalled()

        share.mockRejectedValueOnce(new Error())
        await act(async () => void fireEvent.click(screen.getByRole('button', { name: '공유' })))
        expect(showError).toHaveBeenCalledTimes(1)
    })

    test('휴대폰에서는 사진에 저장이 먼저 나온다', () => {
        shareCapability = { isSupported: true, isMobile: true }
        render(createPanel())
        const labels = screen.getAllByRole('button').map(({ textContent }) => textContent)

        expect(labels.slice(0, 2)).toEqual(['사진에 저장', '파일로 다운로드'])
    })
})
