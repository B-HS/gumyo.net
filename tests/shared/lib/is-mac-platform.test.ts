import { afterEach, describe, expect, test } from 'bun:test'
import { isMacPlatform } from '@shared/lib/is-mac-platform'

const setUserAgent = (value: string) => Object.defineProperty(navigator, 'userAgent', { value, configurable: true })

afterEach(() => {
    Reflect.deleteProperty(navigator, 'userAgent')
})

describe('isMacPlatform', () => {
    test.each([
        ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', true],
        ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', true],
        ['Mozilla/5.0 (iPad; CPU OS 26_0 like Mac OS X)', true],
        ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', false],
        ['Mozilla/5.0 (X11; Linux x86_64)', false],
        ['Mozilla/5.0 (Linux; Android 16)', false],
    ])('%s 는 %p 다', (userAgent, isMac) => {
        setUserAgent(userAgent)
        expect(isMacPlatform()).toBe(isMac)
    })
})
