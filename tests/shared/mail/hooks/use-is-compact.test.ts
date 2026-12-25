import { afterEach, describe, expect, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { useIsCompact, useIsCompactResolved } from '@shared/mail/hooks/use-is-compact'

const INITIAL_WIDTH_PX = window.innerWidth

const resizeTo = (width: number) => {
    Object.assign(window, { innerWidth: width })
    window.dispatchEvent(new Event('resize'))
}

afterEach(() => {
    resizeTo(INITIAL_WIDTH_PX)
})

describe.each([
    { width: 1023, isCompact: true },
    { width: 1024, isCompact: false },
])('폭 $width', ({ width, isCompact }) => {
    test('좁은 화면인지 돌려준다', () => {
        resizeTo(width)

        expect(renderHook(useIsCompact).result.current).toBe(isCompact)
    })

    test('hydration 중에는 undefined 이고 끝나면 실제 값이다', () => {
        resizeTo(width)
        const values: (boolean | undefined)[] = []
        renderHook(() => values.push(useIsCompactResolved()), { hydrate: true })

        expect(values[0]).toBeUndefined()
        expect(values.slice(1)).not.toContain(!isCompact)
        expect(values.at(-1)).toBe(isCompact)
    })
})
