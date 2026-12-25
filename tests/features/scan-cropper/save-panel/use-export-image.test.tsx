import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { renderHook, waitFor } from '@testing-library/react'
import type { ScanResult } from '@shared/scan-cropper/lib/image.type'
import { useExportImage } from '@features/scan-cropper/save-panel/use-export-image'
import { DEFAULT_SAVE_SETTINGS, type SaveSettings } from '@features/scan-cropper/save-panel/use-save-settings'

const FULL_WIDTH = 1000
const PREVIEW_WIDTH = 900
const RESULT: ScanResult = { image: { width: FULL_WIDTH, height: 500, data: new Uint8ClampedArray(FULL_WIDTH * 500 * 4) }, mode: 'color', version: 1 }

let drawnWidths: number[] = []
let encode: () => Blob | null = () => new Blob(['scan'])
const restores: (() => void)[] = []

beforeEach(() => {
    drawnWidths = []
    encode = () => new Blob(['scan'])
    const getContext = spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
        const methods = Object.fromEntries(
            ['clearRect', 'save', 'restore', 'scale', 'translate', 'rotate', 'putImageData', 'fillRect'].map((name) => [name, mock()]),
        )
        return Object.assign(methods, { drawImage: () => drawnWidths.push(this.width) }) as never
    })
    const toBlob = spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(encode()))
    restores.push(
        () => getContext.mockRestore(),
        () => toBlob.mockRestore(),
    )
})
afterEach(() => restores.splice(0).forEach((restore) => restore()))

const renderExport = () => {
    const view = renderHook(({ settings }: { settings: SaveSettings }) => useExportImage(RESULT, settings), {
        initialProps: { settings: DEFAULT_SAVE_SETTINGS },
    })
    view.result.current.previewRef.current = document.createElement('canvas')
    return view
}

test('미리보기를 그린 뒤 설정이 바뀌면 큰 계산을 시작하지 않는다', async () => {
    const { result, rerender } = renderExport()
    await waitFor(() => expect(drawnWidths).toEqual([PREVIEW_WIDTH]), { interval: 2 })
    expect(result.current.isExporting).toBe(true)

    rerender({ settings: { ...DEFAULT_SAVE_SETTINGS, resolution: '50' } })
    await waitFor(() => expect(result.current.isExporting).toBe(false))
    expect(drawnWidths).toEqual([PREVIEW_WIDTH, FULL_WIDTH / 2, FULL_WIDTH / 2])
})

test('설정이 바뀌면 앞 설정으로 만든 파일을 내주지 않는다', async () => {
    const { result, rerender } = renderExport()
    await waitFor(() => expect(result.current.blob?.size).toBe(4))

    rerender({ settings: { ...DEFAULT_SAVE_SETTINGS, format: 'jpeg' } })
    expect(result.current.blob).toBeNull()
    expect(result.current.isExporting).toBe(true)
})

test('파일을 만들지 못하면 오류로 끝난다', async () => {
    encode = () => null
    const { result } = renderExport()

    await waitFor(() => expect(result.current.hasError).toBe(true))
    expect(result.current.blob).toBeNull()
    expect(result.current.isExporting).toBe(false)
})
