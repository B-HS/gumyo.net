import { describe, expect, mock, test } from 'bun:test'
import { renderHook, act } from '@testing-library/react'
import type { PointerEvent, RefObject } from 'react'
import { usePullToRefresh, shouldTriggerRefresh } from '@shared/mail/hooks/use-pull-to-refresh'

const scrollRefAt = (scrollTop: number) => {
    const el = document.createElement('div')
    Object.defineProperty(el, 'scrollTop', { configurable: true, value: scrollTop })
    return { current: el } as RefObject<HTMLElement | null>
}

const touch = (clientY: number) => ({ pointerType: 'touch', clientX: 0, clientY }) as PointerEvent
const mouse = (clientY: number) => ({ pointerType: 'mouse', clientX: 0, clientY }) as PointerEvent

describe('shouldTriggerRefresh', () => {
    test('임계값 이상이면 true', () => {
        expect(shouldTriggerRefresh(70, 64)).toBe(true)
    })

    test('임계값 미만이면 false', () => {
        expect(shouldTriggerRefresh(40, 64)).toBe(false)
    })
})

describe('usePullToRefresh', () => {
    test('상단에서 임계값 넘게 당기면 onRefresh를 호출한다', async () => {
        const onRefresh = mock(async () => {})
        const scrollRef = scrollRefAt(0)
        const { result } = renderHook(() => usePullToRefresh({ scrollRef, onRefresh, triggerThreshold: 40, resistance: 1, maxDistance: 200 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(60)))
        expect(result.current.pullDistance).toBeGreaterThan(0)
        await act(async () => {
            result.current.onPointerUp()
        })
        expect(onRefresh).toHaveBeenCalledTimes(1)
        expect(result.current.pullDistance).toBe(0)
        expect(result.current.isRefreshing).toBe(false)
    })

    test('임계값 미만으로 당기면 onRefresh를 호출하지 않는다', () => {
        const onRefresh = mock(async () => {})
        const scrollRef = scrollRefAt(0)
        const { result } = renderHook(() => usePullToRefresh({ scrollRef, onRefresh, triggerThreshold: 40, resistance: 1 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(20)))
        act(() => result.current.onPointerUp())
        expect(onRefresh).not.toHaveBeenCalled()
        expect(result.current.pullDistance).toBe(0)
    })

    test('스크롤이 상단이 아니면 당김을 시작하지 않는다', () => {
        const onRefresh = mock(async () => {})
        const scrollRef = scrollRefAt(120)
        const { result } = renderHook(() => usePullToRefresh({ scrollRef, onRefresh, triggerThreshold: 40, resistance: 1 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(80)))
        act(() => result.current.onPointerUp())
        expect(onRefresh).not.toHaveBeenCalled()
        expect(result.current.pullDistance).toBe(0)
    })

    test('마우스(비터치) 입력은 무시한다', () => {
        const onRefresh = mock(async () => {})
        const scrollRef = scrollRefAt(0)
        const { result } = renderHook(() => usePullToRefresh({ scrollRef, onRefresh, triggerThreshold: 40, resistance: 1 }))
        act(() => result.current.onPointerDown(mouse(0)))
        act(() => result.current.onPointerMove(touch(80)))
        act(() => result.current.onPointerUp())
        expect(onRefresh).not.toHaveBeenCalled()
    })

    test('enabled=false면 당기지 않는다', () => {
        const onRefresh = mock(async () => {})
        const scrollRef = scrollRefAt(0)
        const { result } = renderHook(() => usePullToRefresh({ scrollRef, onRefresh, enabled: false, triggerThreshold: 40, resistance: 1 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(80)))
        act(() => result.current.onPointerUp())
        expect(onRefresh).not.toHaveBeenCalled()
    })
})
