import { describe, expect, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { useUnsavedChangesWarning } from '@shared/hooks/use-unsaved-changes-warning'

const leave = () => {
    const event = new Event('beforeunload', { cancelable: true })
    Object.defineProperty(event, 'returnValue', { writable: true, value: '처음 값' })
    window.dispatchEvent(event)
    return event
}

describe('useUnsavedChangesWarning', () => {
    test('켜져 있으면 예전 브라우저의 방식까지 함께 경고한다', () => {
        renderHook(() => useUnsavedChangesWarning(true))

        const event = leave()

        expect(event.defaultPrevented).toBe(true)
        expect(event).toHaveProperty('returnValue', '')
    })

    test('저장이 끝나 꺼지면 경고하지 않는다', () => {
        const { rerender } = renderHook(useUnsavedChangesWarning, { initialProps: true })
        rerender(false)

        expect(leave().defaultPrevented).toBe(false)
    })

    test('화면을 떠나면 경고하지 않는다', () => {
        renderHook(() => useUnsavedChangesWarning(true)).unmount()

        expect(leave().defaultPrevented).toBe(false)
    })
})
