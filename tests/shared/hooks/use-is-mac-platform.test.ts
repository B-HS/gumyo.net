import { afterEach, describe, expect, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { useIsMacPlatform } from '@shared/hooks/use-is-mac-platform'

const readValues = (value: string) => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value })
    const values: boolean[] = []
    renderHook(() => values.push(useIsMacPlatform()), { hydrate: true })
    return values
}

afterEach(() => {
    Reflect.deleteProperty(navigator, 'userAgent')
})

describe('useIsMacPlatform', () => {
    test.each([
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)',
        'Mozilla/5.0 (iPad; CPU OS 18_0)',
    ])('%s 는 처음부터 Mac 표기다', (value) => {
        expect(new Set(readValues(value))).toEqual(new Set([true]))
    })

    test('다른 기기는 Mac 으로 그린 뒤 hydration 이 끝나면 바뀐다', () => {
        expect(readValues('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toEqual([true, false])
    })
})
