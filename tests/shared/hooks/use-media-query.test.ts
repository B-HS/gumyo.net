import { beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { FINE_POINTER_MEDIA_QUERY } from '@shared/constants/media-query'
import { useIsMobile, useMediaQuery } from '@shared/hooks/use-media-query'

const INITIAL_WIDTH_PX = window.innerWidth

const resizeTo = (width: number) => {
    Object.assign(window, { innerWidth: width })
    window.dispatchEvent(new Event('resize'))
}

beforeEach(() => {
    resizeTo(INITIAL_WIDTH_PX)
})

describe('useMediaQuery', () => {
    test('hydration 중에는 false 이고 끝나면 실제 값이다', () => {
        const values: boolean[] = []
        renderHook(() => values.push(useMediaQuery('(min-width: 1px)')), { hydrate: true })

        expect(values).toEqual([false, true])
    })

    test('창 크기가 바뀌면 값이 바뀐다', () => {
        const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))

        act(() => resizeTo(1024))
        expect(result.current).toBe(true)
        act(() => resizeTo(1023))
        expect(result.current).toBe(false)
    })

    test('질의가 바뀌면 새 질의의 값을 돌려준다', () => {
        const { result, rerender } = renderHook(useMediaQuery, { initialProps: '(min-width: 1px)' })
        expect(result.current).toBe(true)

        rerender('(max-width: 1px)')
        expect(result.current).toBe(false)
    })

    test('포인터 종류를 읽고 화면을 떠나면 구독을 끊는다', () => {
        const mediaQueryList = window.matchMedia(FINE_POINTER_MEDIA_QUERY)
        const matchMedia = spyOn(window, 'matchMedia').mockReturnValue(mediaQueryList)
        const removeListener = spyOn(mediaQueryList, 'removeEventListener')
        const { result, unmount } = renderHook(() => useMediaQuery(FINE_POINTER_MEDIA_QUERY))

        expect(matchMedia).toHaveBeenCalledWith('(pointer: fine)')
        expect(result.current).toBe(mediaQueryList.matches)
        unmount()
        expect(removeListener).toHaveBeenCalledTimes(1)

        matchMedia.mockRestore()
    })
})

describe('useIsMobile', () => {
    test.each([
        { width: 767, isMobile: true },
        { width: 768, isMobile: false },
    ])('폭 %p', ({ width, isMobile }) => {
        resizeTo(width)

        expect(renderHook(useIsMobile).result.current).toBe(isMobile)
    })
})
