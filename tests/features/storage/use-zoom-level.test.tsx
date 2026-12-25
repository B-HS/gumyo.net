import { beforeEach, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { useZoomLevel } from '@features/storage/zoom-level/use-zoom-level'

const KEY = 'storage-zoom-level'

beforeEach(() => window.localStorage.clear())

test('hydration 중에는 3이고 끝나면 저장한 값이다', () => {
    window.localStorage.setItem(KEY, '5')
    const levels: number[] = []
    const { result } = renderHook(
        () => {
            const zoom = useZoomLevel()
            levels.push(zoom.zoomLevel)
            return zoom
        },
        { hydrate: true },
    )

    expect(levels).toEqual([3, 5])
    expect(result.current).toMatchObject({ isMin: false, isMax: true })
})

test('1부터 5 밖의 값이면 3이다', () => {
    ;['0', '6', '2.5', '', 'abc'].forEach((value) => {
        window.localStorage.setItem(KEY, value)
        expect(renderHook(useZoomLevel).result.current.zoomLevel).toBe(3)
    })
})

test('바꾸면 저장하고 화면에 알린다', () => {
    const { result } = renderHook(useZoomLevel)
    act(() => result.current.setZoomLevel(1))

    expect(result.current).toMatchObject({ zoomLevel: 1, isMin: true, isMax: false })
    expect(window.localStorage.getItem(KEY)).toBe('1')
})
