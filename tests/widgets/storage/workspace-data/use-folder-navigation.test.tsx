import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import * as navigation from 'next/navigation'

mock.module('next/navigation', () => ({ ...navigation, useSearchParams: () => new URLSearchParams(window.location.search) }))

const { useFolderNavigation } = await import('@widgets/storage/workspace-data/use-folder-navigation')

const pushState = spyOn(window.history, 'pushState')
const replaceState = spyOn(window.history, 'replaceState')

const renderAt = (address: string) => {
    window.history.replaceState(null, '', address)
    replaceState.mockClear()
    return renderHook(useFolderNavigation)
}

beforeEach(() => {
    pushState.mockClear()
})

describe('useFolderNavigation', () => {
    test('주소의 폴더를 읽는다', () => {
        expect(renderAt('/storage?folder=folder-1').result.current.folderId).toBe('folder-1')
        expect(renderAt('/storage').result.current.folderId).toBeNull()
    })

    test('폴더를 열면 주소에 남아 새로고침해도 그 폴더다', () => {
        const { result, rerender } = renderAt('/storage')

        act(() => result.current.openFolder('folder-1'))
        rerender()
        expect(window.location.search).toBe('?folder=folder-1')
        expect(result.current.folderId).toBe('folder-1')
        expect(pushState).toHaveBeenCalledTimes(1)
        expect(renderHook(useFolderNavigation).result.current.folderId).toBe('folder-1')
    })

    test('홈을 열면 쿼리를 지운다', () => {
        const { result } = renderAt('/storage?folder=folder-1')

        act(() => result.current.openFolder(null))
        expect([window.location.pathname, window.location.search]).toEqual(['/storage', ''])
    })

    test('이미 열린 폴더면 기록을 남기지 않는다', () => {
        const { result } = renderAt('/storage?folder=folder-1')

        act(() => result.current.openFolder('folder-1'))
        expect(pushState).not.toHaveBeenCalled()
        expect(replaceState).not.toHaveBeenCalled()
    })

    test('바꿔치기로 열면 뒤로 가기에 이전 폴더가 남지 않는다', () => {
        const { result } = renderAt('/storage?folder=folder-1')

        act(() => result.current.openFolder(null, { isReplaced: true }))
        expect(pushState).not.toHaveBeenCalled()
        expect(replaceState).toHaveBeenCalledTimes(1)
        expect(window.location.search).toBe('')
    })
})
