import { beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { useState, type FC } from 'react'
import { CurveEditor } from '@features/scan-cropper/save-panel/curve-editor'
import type { CurvePoints } from '@shared/scan-cropper/lib/color-adjustments'

const SIZE = 200
const POINTS: CurvePoints = [
    { x: 0, y: 0 },
    { x: 0.5, y: 0.5 },
    { x: 1, y: 1 },
]

const handleChange = mock<(points: CurvePoints) => void>()

const Harness: FC = () => {
    const [points, setPoints] = useState(POINTS)

    return (
        <CurveEditor
            points={points}
            color='currentColor'
            label='곡선'
            getPointLabel={(index) => `포인트 ${index + 1}`}
            onChange={(next) => {
                handleChange(next)
                setPoints(next)
            }}
        />
    )
}

type PointerInit = { x?: number; y?: number; pointerId?: number; isPrimary?: boolean; button?: number; time?: number }

const firePointer = (
    type: 'pointerDown' | 'pointerMove' | 'pointerUp',
    target: Element,
    { x = 0, y = 0, pointerId = 1, isPrimary = true, button = 0, time = 0 }: PointerInit = {},
) => {
    const event = createEvent[type](target, { clientX: x * SIZE, clientY: (1 - y) * SIZE, pointerId, isPrimary, button })
    Object.defineProperty(event, 'timeStamp', { value: time })
    fireEvent(target, event)
}

const getSurface = () => screen.getByRole('group', { name: '곡선' })
const getPoint = (order: number) => screen.getByRole('slider', { name: `포인트 ${order}` })
const getLastPoints = () => handleChange.mock.lastCall?.[0]

beforeEach(() => {
    handleChange.mockClear()
    render(<Harness />)
    const surface = getSurface()
    spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, SIZE, SIZE))
    surface.setPointerCapture = () => {}
})

test('빈 곳을 누르면 점이 차례에 맞게 생기고 이어서 끌 수 있다', () => {
    firePointer('pointerDown', getSurface(), { x: 0.25, y: 0.75 })
    expect(getLastPoints()).toEqual([
        { x: 0, y: 0 },
        { x: 0.25, y: 0.75 },
        { x: 0.5, y: 0.5 },
        { x: 1, y: 1 },
    ])

    firePointer('pointerMove', getSurface(), { x: 0.9, y: 0.5 })
    expect(getLastPoints()?.[1]).toEqual({ x: 0.48, y: 0.5 })

    firePointer('pointerUp', getSurface())
    handleChange.mockClear()
    firePointer('pointerMove', getSurface(), { x: 0.1, y: 0.1 })
    expect(handleChange).not.toHaveBeenCalled()
})

test('끝점은 위아래로만 움직인다', () => {
    firePointer('pointerDown', getPoint(1))
    firePointer('pointerMove', getSurface(), { x: 0.4, y: 0.25 })
    expect(getLastPoints()?.[0]).toEqual({ x: 0, y: 0.25 })
    firePointer('pointerUp', getSurface())

    firePointer('pointerDown', getPoint(3))
    firePointer('pointerMove', getSurface(), { x: 0.4, y: 0.75 })
    expect(getLastPoints()?.[2]).toEqual({ x: 1, y: 0.75 })
})

test('두 번 누르면 안쪽 점만 지워진다', () => {
    const doubleTap = (order: number, start: number) =>
        [start, start + 100].forEach((time) => {
            firePointer('pointerDown', getPoint(order), { time })
            firePointer('pointerUp', getSurface(), { time })
        })

    doubleTap(1, 1000)
    doubleTap(3, 2000)
    expect(handleChange).not.toHaveBeenCalled()

    doubleTap(2, 3000)
    expect(handleChange.mock.calls).toEqual([
        [
            [
                { x: 0, y: 0 },
                { x: 1, y: 1 },
            ],
        ],
    ])
})

test('두 번째 포인터와 오른쪽 버튼은 점을 만들거나 옮기지 않는다', () => {
    firePointer('pointerDown', getSurface(), { x: 0.2, y: 0.2, button: 2 })
    firePointer('pointerDown', getPoint(2), { button: 2 })
    firePointer('pointerMove', getSurface(), { x: 0.6, y: 0.6 })
    expect(handleChange).not.toHaveBeenCalled()

    firePointer('pointerDown', getPoint(2))
    firePointer('pointerDown', getPoint(1), { pointerId: 2, isPrimary: false })
    firePointer('pointerDown', getSurface(), { x: 0.8, y: 0.2, pointerId: 2, isPrimary: false })
    firePointer('pointerMove', getSurface(), { x: 0.8, y: 0.2, pointerId: 2, isPrimary: false })
    firePointer('pointerUp', getSurface(), { pointerId: 2, isPrimary: false })
    expect(handleChange).not.toHaveBeenCalled()

    firePointer('pointerMove', getSurface(), { x: 0.6, y: 0.7 })
    expect(handleChange).toHaveBeenCalledTimes(1)
    expect(getLastPoints()?.[1]?.x).toBeCloseTo(0.6)
    expect(getLastPoints()?.[1]?.y).toBeCloseTo(0.7)
})

test('방향키로 옮기고 Delete 로 안쪽 점만 지운다', () => {
    fireEvent.keyDown(getPoint(2), { key: 'ArrowUp' })
    expect(getPoint(2).getAttribute('aria-valuenow')).toBe('51')
    fireEvent.keyDown(getPoint(2), { key: 'ArrowRight', shiftKey: true })
    expect(getLastPoints()?.[1]?.x).toBeCloseTo(0.55)

    handleChange.mockClear()
    fireEvent.keyDown(getPoint(1), { key: 'ArrowRight' })
    fireEvent.keyDown(getPoint(1), { key: 'Delete' })
    fireEvent.keyDown(getPoint(3), { key: 'Backspace' })
    expect(handleChange).not.toHaveBeenCalled()

    fireEvent.keyDown(getPoint(2), { key: 'Delete' })
    expect(getLastPoints()).toEqual([
        { x: 0, y: 0 },
        { x: 1, y: 1 },
    ])
})
