import { describe, expect, test } from 'bun:test'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'

describe('isSafeLinkUrl', () => {
    test.each(['https://example.com', 'http://example.com/path?q=1', 'mailto:stay@example.com', 'tel:+81-6-0000-0000'])(
        '%s 는 링크로 쓴다',
        (value) => {
            expect(isSafeLinkUrl(value)).toBe(true)
        },
    )

    test.each([
        'javascript:alert(1)',
        'JavaScript:alert(1)',
        ' javascript:alert(1)',
        'java\nscript:alert(1)',
        'data:text/html,test',
        'vbscript:test',
        'file:///etc/hosts',
        'blob:https://example.com/id',
        '//example.com',
        '/trips',
        'example.com',
        '',
    ])('%j 는 링크로 쓰지 않는다', (value) => {
        expect(isSafeLinkUrl(value)).toBe(false)
    })
})
