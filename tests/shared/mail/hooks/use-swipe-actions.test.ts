import { describe, expect, mock, test } from 'bun:test'
import { renderHook, act } from '@testing-library/react'
import type { PointerEvent } from 'react'
import { useSwipeActions, resolveSwipeCommit } from '@shared/mail/hooks/use-swipe-actions'

const touch = (clientX: number, clientY = 0) => ({ pointerType: 'touch', clientX, clientY }) as PointerEvent
const mouse = (clientX: number) => ({ pointerType: 'mouse', clientX, clientY: 0 }) as PointerEvent

describe('resolveSwipeCommit', () => {
    test('임계값 이상 오른쪽이면 right', () => {
        expect(resolveSwipeCommit(90, 80)).toBe('right')
    })

    test('임계값 이하 왼쪽이면 left', () => {
        expect(resolveSwipeCommit(-90, 80)).toBe('left')
    })

    test('임계값 미만이면 null', () => {
        expect(resolveSwipeCommit(50, 80)).toBeNull()
        expect(resolveSwipeCommit(-50, 80)).toBeNull()
    })
})

describe('useSwipeActions', () => {
    test('오른쪽으로 임계값 넘게 스와이프하면 onSwipeRight를 호출한다', () => {
        const onSwipeRight = mock()
        const { result } = renderHook(() => useSwipeActions({ onSwipeRight, commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(100)))
        expect(result.current.offset).toBeGreaterThan(0)
        act(() => result.current.onPointerUp())
        expect(onSwipeRight).toHaveBeenCalledTimes(1)
        expect(result.current.offset).toBe(0)
    })

    test('왼쪽으로 임계값 넘게 스와이프하면 onSwipeLeft를 호출한다', () => {
        const onSwipeLeft = mock()
        const { result } = renderHook(() => useSwipeActions({ onSwipeLeft, commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(-100)))
        act(() => result.current.onPointerUp())
        expect(onSwipeLeft).toHaveBeenCalledTimes(1)
    })

    test('임계값 미만이면 커밋하지 않고 원위치로 취소한다', () => {
        const onSwipeRight = mock()
        const onSwipeLeft = mock()
        const { result } = renderHook(() => useSwipeActions({ onSwipeRight, onSwipeLeft, commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(40)))
        act(() => result.current.onPointerUp())
        expect(onSwipeRight).not.toHaveBeenCalled()
        expect(onSwipeLeft).not.toHaveBeenCalled()
        expect(result.current.offset).toBe(0)
    })

    test('세로 이동이 지배적이면 스와이프를 활성화하지 않는다', () => {
        const onSwipeRight = mock()
        const { result } = renderHook(() => useSwipeActions({ onSwipeRight, commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(touch(0, 0)))
        act(() => result.current.onPointerMove(touch(5, 100)))
        expect(result.current.offset).toBe(0)
        act(() => result.current.onPointerUp())
        expect(onSwipeRight).not.toHaveBeenCalled()
    })

    test('마우스(비터치) 입력은 무시한다', () => {
        const onSwipeRight = mock()
        const { result } = renderHook(() => useSwipeActions({ onSwipeRight, commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(mouse(0)))
        act(() => result.current.onPointerMove(mouse(100)))
        act(() => result.current.onPointerUp())
        expect(onSwipeRight).not.toHaveBeenCalled()
        expect(result.current.offset).toBe(0)
    })

    test('enabled=false면 스와이프하지 않는다', () => {
        const onSwipeRight = mock()
        const { result } = renderHook(() => useSwipeActions({ onSwipeRight, enabled: false, commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(100)))
        act(() => result.current.onPointerUp())
        expect(onSwipeRight).not.toHaveBeenCalled()
    })

    test('커밋 후 shouldIgnoreClick가 한 번만 true를 반환한다', () => {
        const { result } = renderHook(() => useSwipeActions({ onSwipeRight: mock(), commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(100)))
        act(() => result.current.onPointerUp())
        expect(result.current.shouldIgnoreClick()).toBe(true)
        expect(result.current.shouldIgnoreClick()).toBe(false)
    })

    test('밀고 나서 클릭이 오지 않아도 다음 누르기는 무시하지 않는다', () => {
        const { result } = renderHook(() => useSwipeActions({ onSwipeRight: mock(), commitThreshold: 80, maxOffset: 200 }))
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerMove(touch(100)))
        act(() => result.current.onPointerUp())
        act(() => result.current.onPointerDown(touch(0)))
        act(() => result.current.onPointerUp())
        expect(result.current.shouldIgnoreClick()).toBe(false)
    })
})
