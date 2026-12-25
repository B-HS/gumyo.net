import { afterEach, beforeAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

const ORIGIN = 'http://badge.localhost'
const QUERY = 'width=250&height=50'
const FOREVER = 'public, max-age=31536000, immutable'
const PICTURE_CSP = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'"
const VISITOR_ADDRESS = '203.0.113.7'
const HUB_HEADERS = {
    'Content-Type': 'image/png',
    'Cache-Control': FOREVER,
    'CDN-Cache-Control': FOREVER,
    'ETag': '"abc"',
    'X-Cache': 'MISS',
    'Content-Security-Policy': PICTURE_CSP,
}

mock.module('next/headers', () => ({
    cookies: async () => ({ getAll: () => [] }),
    headers: async () => new Headers({ 'X-Forwarded-For': VISITOR_ADDRESS }),
}))

const { GET } = await import('@app/sites/badge/api/image/route')
const { GET: GET_SVG } = await import('@app/sites/badge/api/image.svg/route')

const getImage = (query: string, init?: RequestInit) => GET(new Request(`${ORIGIN}/api/image?${query}`, init))

const expectFailure = async (response: Response, status: number) => {
    expect(response.status).toBe(status)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.json()).toEqual({ error: 'Image generation failed', message: expect.any(String) })
}

beforeAll(withoutDom)

beforeEach(() => {
    process.env.HUB_API_URL = 'http://hub.test'
    spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
    mock.restore()
    delete process.env.HUB_API_URL
})

describe('그림', () => {
    test('쿼리를 그대로 넘기고 방문자 주소와 가진 그림의 표시를 함께 보낸다', async () => {
        const query = `${QUERY}&text=%ED%95%9C+a%26b&text=second&_t=1`
        const calls = stubHub(() => new Response('picture', { headers: HUB_HEADERS }))

        await getImage(query, { headers: { 'If-None-Match': '"abc"', 'Cookie': 'theme=dark' } })

        expect(calls.map(({ path }) => path)).toEqual([`/api/image?${query}`])
        expect(Object.fromEntries(calls[0]?.headers ?? [])).toEqual({
            'accept': 'image/*',
            'if-none-match': '"abc"',
            'x-forwarded-for': VISITOR_ADDRESS,
        })
    })

    test('그림과 정한 머리글만 넘긴다', async () => {
        const otherHeaders = {
            'Vary': 'origin, access-control-request-headers',
            'X-RateLimit-Limit': '300',
            'Access-Control-Allow-Credentials': 'true',
            'Content-Encoding': 'identity',
            'Content-Length': '7',
        }
        stubHub(() => new Response('picture', { headers: { ...HUB_HEADERS, ...otherHeaders } }))

        const response = await getImage(QUERY)

        expect(response.status).toBe(200)
        expect(await response.text()).toBe('picture')
        expect(new Headers(response.headers)).toEqual(new Headers(HUB_HEADERS))
    })

    test('빠진 것이 있는 그림의 짧은 저장 시간을 지킨다', async () => {
        stubHub(() => new Response('picture', { headers: { ...HUB_HEADERS, 'Cache-Control': 'public, max-age=300' } }))

        expect((await getImage(QUERY)).headers.get('Cache-Control')).toBe('public, max-age=300')
    })

    test('가진 그림과 같으면 본문 없이 304 다', async () => {
        stubHub(() => new Response(null, { status: 304, headers: { 'ETag': '"abc"', 'Cache-Control': FOREVER } }))

        const response = await getImage(QUERY)

        expect(response.status).toBe(304)
        expect(response.body).toBeNull()
        expect(response.headers.get('ETag')).toBe('"abc"')
    })

    test('SVG 주소는 format 을 맨 앞에 붙인다', async () => {
        const calls = stubHub(() => new Response('<svg/>', { headers: { ...HUB_HEADERS, 'Content-Type': 'image/svg+xml' } }))

        const response = await GET_SVG(new Request(`${ORIGIN}/api/image.svg?${QUERY}&format=png`))

        expect(calls[0]?.path).toBe(`/api/image?format=svg&${QUERY}&format=png`)
        expect(response.headers.get('Content-Type')).toBe('image/svg+xml')
    })
})

describe('오류', () => {
    test('400 은 옛 앱의 모양과 이유로 바꾼다', async () => {
        stubHub(() => createErrorResponse(400, 'VALIDATION_ERROR', 'Validation failed'))

        const response = await getImage('width=5000')

        expect(response.status).toBe(400)
        expect(response.headers.get('Cache-Control')).toBe('no-store')
        expect(await response.json()).toEqual({
            error: 'Invalid parameter',
            details: [
                { field: 'width', message: 'Width must be between 1 and 4096' },
                { field: 'height', message: 'Height is required' },
            ],
        })
    })

    test('SVG 주소의 이유는 SVG 로 센다', async () => {
        stubHub(() => createErrorResponse(400, 'VALIDATION_ERROR', 'Validation failed'))

        const response = await GET_SVG(new Request(`${ORIGIN}/api/image.svg?${QUERY}&icon=ts&iconSize=1415&scale=3`))

        expect(await response.json()).toMatchObject({ details: [{ field: 'iconSize' }] })
    })

    test('요청이 많으면 기다릴 시간을 알린다', async () => {
        stubHub(() => createErrorResponse(429, 'RATE_LIMITED', 'Too many requests'))

        const response = await getImage(QUERY)

        expect(response.status).toBe(429)
        expect(response.headers.get('Retry-After')).toBe('60')
        expect(response.headers.get('Cache-Control')).toBe('no-store')
        expect(await response.json()).toEqual({ error: 'Too many requests' })
    })

    test.each([
        [500, 500],
        [404, 500],
        [502, 503],
        [503, 503],
    ])('hub 의 %i 는 %i 다', async (hubStatus, status) => {
        stubHub(() => new Response('failed', { status: hubStatus }))

        await expectFailure(await getImage(QUERY), status)
    })

    test('hub 가 답하지 않거나 시간을 넘기면 503 이다', async () => {
        stubHub(() => Promise.reject(new TypeError('fetch failed')))
        await expectFailure(await getImage(QUERY), 503)

        spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(new DOMException('timeout', 'TimeoutError')))
        stubHub(({ init }) => (init.signal?.aborted ? Promise.reject(init.signal.reason) : new Response('picture')))
        await expectFailure(await getImage(QUERY), 503)
    })

    test('운영에서 hub 주소가 없으면 503 이다', async () => {
        const { NODE_ENV, NEXT_PUBLIC_HUB_API_URL } = process.env
        delete process.env.HUB_API_URL
        delete process.env.NEXT_PUBLIC_HUB_API_URL
        Object.assign(process.env, { NODE_ENV: 'production' })
        const calls = stubHub(() => new Response('picture'))

        try {
            await expectFailure(await getImage(QUERY), 503)
            expect(calls).toEqual([])
        } finally {
            Object.assign(process.env, { NODE_ENV, ...(NEXT_PUBLIC_HUB_API_URL !== undefined && { NEXT_PUBLIC_HUB_API_URL }) })
        }
    })
})
