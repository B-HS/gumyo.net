import { afterAll, afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState, type FC } from 'react'
import type { Point } from '@shared/lib/document-scan/geometry'
import messages from '@shared/scan-cropper/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { CornerEditor } = await import('@features/scan-cropper/corner-editor/corner-editor')

const IMAGE = { width: 400, height: 200 }
const DISPLAY = { width: 200, height: 100 }
const POINTS = [
    { x: 40, y: 20 },
    { x: 360, y: 20 },
    { x: 360, y: 180 },
    { x: 40, y: 180 },
]
const PRIMARY_POINTER = { pointerId: 1, isPrimary: true, button: 0 }
const SECOND_POINTER = { pointerId: 2, isPrimary: false, button: 0 }

const handleChange = mock<(points: Point[]) => void>()
const frames = new Map<number, FrameRequestCallback>()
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

const Harness: FC = () => {
    const [points, setPoints] = useState<Point[]>(POINTS)

    const handlePointsChange = (nextPoints: Point[]) => {
        handleChange(nextPoints)
        setPoints(nextPoints)
    }

    return (
        <CornerEditor
            image={document.createElement('canvas')}
            imageWidth={IMAGE.width}
            imageHeight={IMAGE.height}
            points={points}
            onChange={handlePointsChange}
        />
    )
}

const renderEditor = () => {
    render(<Harness />)
    return screen.getByRole('application')
}

const runFrames = () =>
    act(() => {
        const callbacks = [...frames.values()]
        frames.clear()
        callbacks.forEach((callback) => callback(0))
    })

const getStatus = () => screen.getByRole('status').textContent

beforeEach(() => {
    handleChange.mockClear()
    frames.clear()
    Object.assign(globalThis, { ResizeObserver: ImmediateResizeObserver })
    Object.defineProperty(HTMLDivElement.prototype, 'clientWidth', { configurable: true, value: DISPLAY.width })
    spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, DISPLAY.width, DISPLAY.height))
    spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
        const id = frames.size + 1
        frames.set(id, callback)
        return id
    })
    spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
        frames.delete(id)
    })
})

afterEach(() => mock.restore())
afterAll(() => {
    Object.assign(globalThis, { ResizeObserver: originalResizeObserver })
    Reflect.deleteProperty(HTMLDivElement.prototype, 'clientWidth')
})

describe('키보드', () => {
    test('초점을 받으면 첫 꼭짓점을 고르고 자리를 알린다', () => {
        const canvas = renderEditor()
        expect(getStatus()).toBe('')

        act(() => canvas.focus())
        expect(getStatus()).toBe('꼭짓점 4개 중 1번: 40, 20')
    })

    test('Enter 로 다음, Shift+Enter 로 이전 꼭짓점을 고르고 끝에서 돌아간다', () => {
        const canvas = renderEditor()
        act(() => canvas.focus())
        fireEvent.keyDown(canvas, { key: 'Enter' })
        expect(getStatus()).toBe('꼭짓점 4개 중 2번: 360, 20')

        fireEvent.keyDown(canvas, { key: 'Enter', shiftKey: true })
        fireEvent.keyDown(canvas, { key: 'Enter', shiftKey: true })
        expect(getStatus()).toBe('꼭짓점 4개 중 4번: 40, 180')

        fireEvent.keyDown(canvas, { key: 'Enter' })
        expect(getStatus()).toBe('꼭짓점 4개 중 1번: 40, 20')
    })

    test('방향키는 1px, Shift 와 함께 10px 옮기고 그림 밖으로 나가지 않는다', () => {
        const canvas = renderEditor()
        act(() => canvas.focus())
        fireEvent.keyDown(canvas, { key: 'ArrowRight' })
        expect(handleChange.mock.lastCall?.[0]).toEqual([{ x: 41, y: 20 }, ...POINTS.slice(1)])

        fireEvent.keyDown(canvas, { key: 'ArrowUp', shiftKey: true })
        fireEvent.keyDown(canvas, { key: 'ArrowUp', shiftKey: true })
        fireEvent.keyDown(canvas, { key: 'ArrowUp', shiftKey: true })
        expect(handleChange.mock.lastCall?.[0][0]).toEqual({ x: 41, y: 0 })
        expect(getStatus()).toBe('꼭짓점 4개 중 1번: 41, 0')
    })
})

describe('끌기', () => {
    test('한 프레임에 한 번만 알리고 놓을 때 마지막 자리를 반영한다', () => {
        const canvas = renderEditor()
        fireEvent.pointerDown(canvas, { ...PRIMARY_POINTER, clientX: 182, clientY: 88 })
        expect(document.activeElement).toBe(canvas)
        fireEvent.pointerMove(canvas, { ...PRIMARY_POINTER, clientX: 170, clientY: 80 })
        fireEvent.pointerMove(canvas, { ...PRIMARY_POINTER, clientX: 160, clientY: 70 })
        expect(handleChange).not.toHaveBeenCalled()

        runFrames()
        expect(handleChange.mock.calls).toEqual([[[POINTS[0], POINTS[1], { x: 320, y: 140 }, POINTS[3]]]])

        fireEvent.pointerMove(canvas, { ...PRIMARY_POINTER, clientX: 900, clientY: -50 })
        fireEvent.pointerUp(canvas, { ...PRIMARY_POINTER, clientX: 900, clientY: -50 })
        expect(handleChange.mock.lastCall?.[0][2]).toEqual({ x: 399, y: 0 })
        expect(getStatus()).toBe('꼭짓점 4개 중 3번: 399, 0')

        runFrames()
        expect(handleChange).toHaveBeenCalledTimes(2)
    })

    test('손잡이에서 24px 보다 멀면 잡지 않는다', () => {
        const canvas = renderEditor()
        fireEvent.pointerDown(canvas, { ...PRIMARY_POINTER, clientX: 100, clientY: 50 })
        fireEvent.pointerMove(canvas, { ...PRIMARY_POINTER, clientX: 110, clientY: 50 })
        runFrames()

        expect(handleChange).not.toHaveBeenCalled()
    })

    test('두 번째 포인터의 이동과 놓기를 무시한다', () => {
        const canvas = renderEditor()
        fireEvent.pointerDown(canvas, { ...PRIMARY_POINTER, clientX: 20, clientY: 10 })
        fireEvent.pointerDown(canvas, { ...SECOND_POINTER, clientX: 180, clientY: 90 })
        fireEvent.pointerMove(canvas, { ...SECOND_POINTER, clientX: 150, clientY: 60 })
        runFrames()
        expect(handleChange).not.toHaveBeenCalled()

        fireEvent.pointerUp(canvas, { ...SECOND_POINTER, clientX: 150, clientY: 60 })
        fireEvent.pointerMove(canvas, { ...PRIMARY_POINTER, clientX: 30, clientY: 20 })
        runFrames()
        expect(handleChange.mock.calls).toEqual([[[{ x: 60, y: 40 }, ...POINTS.slice(1)]]])
    })

    test('오른쪽 버튼으로는 끌기가 시작되지 않는다', () => {
        const canvas = renderEditor()
        fireEvent.pointerDown(canvas, { ...PRIMARY_POINTER, button: 2, clientX: 20, clientY: 10 })
        fireEvent.pointerMove(canvas, { ...PRIMARY_POINTER, clientX: 30, clientY: 20 })
        runFrames()

        expect(handleChange).not.toHaveBeenCalled()
    })
})
