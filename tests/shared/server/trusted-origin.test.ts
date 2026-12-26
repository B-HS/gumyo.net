import { describe, expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { isTrustedOrigin } = await import('@shared/server/trusted-origin')

const ALLOWED = ['https://trip.gumyo.net']

describe('출처 비교', () => {
    test('허용 목록에 있는 출처만 받는다', () => {
        expect(isTrustedOrigin('https://trip.gumyo.net', ALLOWED)).toBe(true)
        expect(isTrustedOrigin('https://trip.gumyo.net', [])).toBe(false)
    })

    test.each([
        null,
        '',
        'null',
        'http://trip.gumyo.net',
        'https://trip.gumyo.net:8443',
        'https://trip.gumyo.net/',
        'https://trip.gumyo.net.example.com',
        'https://evil-trip.gumyo.net',
        'http://localhost:3000',
    ])('%p 는 거절한다', (origin) => {
        expect(isTrustedOrigin(origin, ALLOWED)).toBe(false)
    })
})
