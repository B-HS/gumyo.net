import { expect, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'

const readValues = (hydrate: boolean) => {
    const values: boolean[] = []
    renderHook(() => values.push(useIsHydrated()), { hydrate })
    return values
}

test('hydration 중에는 false 이고 끝나면 true 다', () => {
    expect(readValues(true)).toEqual([false, true])
})

test('브라우저에서 처음 그리는 화면은 기다리지 않는다', () => {
    expect(readValues(false)).toEqual([true])
})
