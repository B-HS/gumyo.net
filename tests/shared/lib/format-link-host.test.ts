import { describe, expect, test } from 'bun:test'
import { formatLinkHost } from '@shared/lib/format-link-host'

describe('formatLinkHost', () => {
    test('경로가 있으면 경로까지, 없으면 호스트만 보인다', () => {
        expect(formatLinkHost('https://code.example.test/user')).toBe('code.example.test/user')
        expect(formatLinkHost('https://www.example.test/')).toBe('www.example.test')
        expect(formatLinkHost('https://example.test:8080/a?b=1#c')).toBe('example.test:8080/a')
    })

    test('메일은 주소만 보인다', () => {
        expect(formatLinkHost('mailto:user@example.test')).toBe('user@example.test')
    })

    test('상대 주소는 받지 않는다', () => {
        expect(() => formatLinkHost('/developers')).toThrow()
    })
})
