import { afterEach, beforeEach, describe, expect, jest, mock, test } from 'bun:test'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { createElement } from 'react'
import { useLongPress } from '@shared/mail/hooks/use-long-press'

const DELAY_MS = 500

const advance = (ms: number) => act(() => jest.advanceTimersByTime(ms))

beforeEach(() => {
    jest.useFakeTimers()
})

afterEach(() => {
    jest.useRealTimers()
})

const renderLongPress = () => {
    const onLongPress = mock()
    const { result } = renderHook(() => useLongPress({ onLongPress }))
    return { onLongPress, result }
}

const PressTarget = ({ onLongPress }: { onLongPress: () => void }) => {
    const { onPointerDown, onPointerMove } = useLongPress({ onLongPress })
    return createElement('button', { type: 'button', onPointerDown, onPointerMove })
}

describe('useLongPress', () => {
    test('정한 시간 동안 누르면 한 번 부른다', () => {
        const { onLongPress, result } = renderLongPress()

        act(() => result.current.onPointerDown())
        advance(DELAY_MS - 1)
        expect(onLongPress).not.toHaveBeenCalled()
        advance(1)

        expect(onLongPress).toHaveBeenCalledTimes(1)
    })

    test.each([
        { distance: 20, calls: 0 },
        { distance: 5, calls: 1 },
    ])('누른 채 $distance px 움직이면 $calls 번 부른다', ({ distance, calls }) => {
        const onLongPress = mock()
        render(createElement(PressTarget, { onLongPress }))
        const target = screen.getByRole('button')

        fireEvent.pointerDown(target, { clientX: 0, clientY: 0 })
        fireEvent.pointerMove(target, { clientX: distance, clientY: 0 })
        advance(DELAY_MS)

        expect(onLongPress).toHaveBeenCalledTimes(calls)
    })

    test.each(['onPointerUp', 'onPointerLeave', 'onPointerCancel'] as const)('%s 이면 취소하고 클릭을 막지 않는다', (handler) => {
        const { onLongPress, result } = renderLongPress()

        act(() => result.current.onPointerDown())
        act(() => result.current[handler]())
        advance(DELAY_MS)

        expect(onLongPress).not.toHaveBeenCalled()
        expect(result.current.shouldIgnoreClick()).toBe(false)
    })

    test('두 손가락으로 눌렀다가 떼면 부르지 않는다', () => {
        const { onLongPress, result } = renderLongPress()

        act(() => result.current.onPointerDown())
        act(() => result.current.onPointerDown())
        act(() => result.current.onPointerUp())
        advance(DELAY_MS)

        expect(onLongPress).not.toHaveBeenCalled()
    })

    test('길게 누른 뒤의 클릭은 한 번만 무시한다', () => {
        const { result } = renderLongPress()

        act(() => result.current.onPointerDown())
        advance(DELAY_MS)

        expect(result.current.shouldIgnoreClick()).toBe(true)
        expect(result.current.shouldIgnoreClick()).toBe(false)
    })
})
