import { describe, expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

Object.assign(process.env, { NODE_ENV: 'production' })

const { getTrustedOrigins } = await import('@shared/server/site-origin')
const { assertTrustedOrigin, isTrustedOrigin } = await import('@shared/server/trusted-origin')

const ALLOWED = ['https://trip.gumyo.net']

const createRequest = (origin?: string) =>
    new Request('http://localhost:3000/api/uploads', { method: 'POST', headers: origin === undefined ? {} : { origin } })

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

describe('요청 확인', () => {
    const readError = (origin: string | undefined, allowedOrigins: readonly string[]) => {
        try {
            assertTrustedOrigin(createRequest(origin), allowedOrigins)
            return null
        } catch (error) {
            return error
        }
    }

    test('허용한 출처면 통과한다', () => {
        expect(readError('https://trip.gumyo.net', ALLOWED)).toBeNull()
    })

    test('Origin 이 없거나 다르면 ORIGIN_NOT_ALLOWED 403 을 던진다', () => {
        ;[undefined, 'https://iidx.hyns.dev'].forEach((origin) => {
            expect(readError(origin, ALLOWED)).toMatchObject({ code: 'ORIGIN_NOT_ALLOWED', status: 403 })
        })
    })

    test('운영에서는 자기 사이트의 주소만 통과하고 개발 주소는 막는다', () => {
        expect(readError('https://trip.gumyo.net', getTrustedOrigins('trip'))).toBeNull()
        expect(readError('https://iidx.hyns.dev', getTrustedOrigins('trip'))).toMatchObject({ status: 403 })
        expect(readError('http://trip.localhost:3000', getTrustedOrigins('trip'))).toMatchObject({ status: 403 })
    })
})
