import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { parseKle } from '@entities/keyboard-studio/kle/parse'
import type { PlateGeometry } from '@entities/keyboard-studio/plate/types'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { findPreset, makeKey, makeKeyboard } from '@tests/support/keyboard-studio/keyboard'

const MESH_WAIT_MS = 400
const FIELD_LABELS = ['Switch type', 'Width', 'Height', 'Kerf', 'Style', 'Edge margin X', 'Edge margin Y', 'Corner radius', 'Thickness']
const FILES = [
    ['plate.stl', 'model/stl'],
    ['plate.dxf', 'application/dxf'],
    ['plate.svg', 'image/svg+xml'],
    ['plate.jscad', 'application/javascript'],
]

const meshWidths: number[] = []
mock.module('@entities/keyboard-studio/plate/to-mesh', () => ({
    plateToMesh: ({ widthMm }: PlateGeometry) => {
        meshWidths.push(widthMm)
        return { positions: new Float32Array(9), normals: new Float32Array(9) }
    },
}))

const { showSuccess } = setUpFakeToast()
const { PlatePanel } = await import('@widgets/keyboard-studio/plate-panel/plate-panel')

const createRow = (count: number) => makeKeyboard(Array.from({ length: count }, (_, x) => makeKey({ x })))

const downloads: [string, string][] = []
const createObjectUrl = spyOn(URL, 'createObjectURL')
const clickAnchor = spyOn(HTMLAnchorElement.prototype, 'click')

beforeEach(() => {
    downloads.length = 0
    meshWidths.length = 0
    let lastType = ''
    createObjectUrl.mockImplementation((blob) => {
        if (blob instanceof Blob) lastType = blob.type
        return 'blob:test'
    })
    clickAnchor.mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push([this.download, lastType])
    })
})

afterEach(() => {
    createObjectUrl.mockReset()
    clickAnchor.mockReset()
})

test('모든 칸에 이름이 있고 네 파일을 옛 앱과 같은 이름과 형식으로 내려받는다', () => {
    render(<PlatePanel keyboard={parseKle(findPreset('ansi-60').raw)} />)
    for (const label of FIELD_LABELS) expect(screen.getByLabelText(label)).toBeTruthy()

    for (const [name] of FILES) fireEvent.click(screen.getByRole('button', { name }))

    expect(downloads).toEqual(FILES.map(([name, type]) => [name, type]))
    expect(showSuccess.mock.calls).toEqual(FILES.map(([name]) => [`Downloaded ${name}`]))
})

test('설정을 바꾸면 치수가 바뀌고 구멍의 크기를 비우면 기본값으로 돌아온다', () => {
    render(<PlatePanel keyboard={createRow(2)} />)
    expect(screen.getByText('44.1 × 25.1')).toBeTruthy()

    const margin = screen.getByLabelText('Edge margin X')
    fireEvent.change(margin, { target: { value: '5' } })
    fireEvent.blur(margin)
    expect(screen.getByText('48.1 × 25.1')).toBeTruthy()

    const width = screen.getByLabelText<HTMLInputElement>('Width')
    fireEvent.change(width, { target: { value: '15' } })
    fireEvent.blur(width)
    expect(width.value).toBe('15.0')
    fireEvent.change(width, { target: { value: '' } })
    fireEvent.blur(width)
    fireEvent.change(screen.getByLabelText('Switch type'), { target: { value: 'alps' } })
    expect([width.value, width.placeholder]).toEqual(['', '15.5'])
})

test('자를 키가 없으면 판 대신 안내를 보이고 내려받기를 끈다', () => {
    render(<PlatePanel keyboard={makeKeyboard([makeKey({ decal: true })])} />)

    expect(screen.getByText('No keys to cut')).toBeTruthy()
    expect(screen.queryByRole('img', { name: 'Switch plate preview' })).toBeNull()
    for (const [name] of FILES) expect(screen.getByRole('button', { name }).hasAttribute('disabled')).toBe(true)
})

test('3D 판은 볼 때만 만들고 배열이 연달아 바뀌면 마지막 것만 만든다', async () => {
    const { rerender } = render(<PlatePanel keyboard={createRow(1)} />)
    expect(meshWidths).toEqual([])

    fireEvent.click(screen.getByRole('radio', { name: '3D preview' }))
    for (const count of [2, 3, 4]) rerender(<PlatePanel keyboard={createRow(count)} />)
    await act(() => Bun.sleep(MESH_WAIT_MS))

    expect([...new Set(meshWidths)].map((width) => width.toFixed(2))).toEqual(['25.05', '82.20'])
})
