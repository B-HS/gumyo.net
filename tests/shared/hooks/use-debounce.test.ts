import { afterEach, beforeEach, describe, expect, jest, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { useDebounce } from '@shared/hooks/use-debounce'

const DELAY_MS = 300

const advance = (ms: number) => act(() => jest.advanceTimersByTime(ms))

beforeEach(() => {
    jest.useFakeTimers()
})

afterEach(() => {
    jest.useRealTimers()
})

describe('useDebounce', () => {
    const renderDebounce = () => renderHook(({ value, delayMs }) => useDebounce(value, delayMs), { initialProps: { value: 'a', delayMs: DELAY_MS } })

    test('처음에는 기다리지 않고 받은 값을 돌려준다', () => {
        expect(renderDebounce().result.current).toBe('a')
    })

    test('값이 계속 바뀌는 동안에는 기다리고 멈추면 마지막 값만 한 번 돌려준다', () => {
        const values: string[] = []
        const { rerender } = renderHook(({ value }) => values.push(useDebounce(value, DELAY_MS)), { initialProps: { value: 'a' } })

        rerender({ value: 'ab' })
        advance(DELAY_MS - 1)
        rerender({ value: 'abc' })
        advance(DELAY_MS - 1)
        expect(new Set(values)).toEqual(new Set(['a']))

        advance(1)
        expect(new Set(values)).toEqual(new Set(['a', 'abc']))
    })

    test('받은 지연 시간을 쓴다', () => {
        const { result, rerender } = renderDebounce()

        rerender({ value: 'b', delayMs: DELAY_MS * 2 })
        advance(DELAY_MS)
        expect(result.current).toBe('a')
        advance(DELAY_MS)
        expect(result.current).toBe('b')
    })

    test('화면을 떠나면 타이머를 지운다', () => {
        const { rerender, unmount } = renderDebounce()

        rerender({ value: 'b', delayMs: DELAY_MS })
        unmount()

        expect(jest.getTimerCount()).toBe(0)
    })
})
