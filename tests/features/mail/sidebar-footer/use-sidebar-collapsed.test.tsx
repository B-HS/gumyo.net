import { beforeEach, describe, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { useSidebarCollapsed } from '@features/mail/sidebar-footer/use-sidebar-collapsed'

const STORAGE_KEY = 'mail-sidebar-collapsed'

beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY)
})

describe('useSidebarCollapsed', () => {
    test('저장값이 없으면 펼친 상태로 시작한다', () => {
        const { result } = renderHook(() => useSidebarCollapsed())

        expect(result.current.isCollapsed).toBe(false)
    })

    test('접으면 localStorage 에 저장하고 같은 값을 쓰는 다른 구독자도 바뀐다', () => {
        const first = renderHook(() => useSidebarCollapsed())
        const second = renderHook(() => useSidebarCollapsed())

        act(() => first.result.current.toggle())

        expect(window.localStorage.getItem(STORAGE_KEY)).toBe('true')
        expect(first.result.current.isCollapsed).toBe(true)
        expect(second.result.current.isCollapsed).toBe(true)

        act(() => second.result.current.setIsCollapsed(false))
        expect(first.result.current.isCollapsed).toBe(false)
    })

    test('저장된 접힘 상태로 다시 시작한다', () => {
        window.localStorage.setItem(STORAGE_KEY, 'true')

        const { result } = renderHook(() => useSidebarCollapsed())

        expect(result.current.isCollapsed).toBe(true)
    })
})
