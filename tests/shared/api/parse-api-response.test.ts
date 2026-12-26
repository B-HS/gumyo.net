import { afterEach, beforeEach, describe, expect, type Mock, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { parseApiResponse } from '@shared/api/parse-api-response'

const dataSchema = createApiDataSchema(z.object({ id: z.number() }))
const sessionSchema = z.object({ user: z.object({ id: z.string() }) }).nullable()

const createFailure = (error: unknown, status: number) => Response.json({ success: false, error }, { status })

const createBrokenResponse = (error: Error, status: number) =>
    new Response(new ReadableStream({ pull: (controller) => controller.error(error) }), { status })

let consoleError: Mock<typeof console.error>

beforeEach(() => {
    consoleError = spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
    consoleError.mockRestore()
})

describe('성공 응답', () => {
    test('data 를 돌려준다', async () => {
        expect(await parseApiResponse(Response.json({ success: true, data: { id: 1 } }), dataSchema)).toEqual({ id: 1 })
    })

    test('로그인하지 않은 세션의 null 은 오류가 아니다', async () => {
        expect(await parseApiResponse(Response.json(null), sessionSchema)).toBeNull()
    })

    test('본문이 없는 204 는 z.void() 로 받는다', async () => {
        expect(await parseApiResponse(new Response(null, { status: 204 }), z.void())).toBeUndefined()
    })

    test('data 가 있는 200 을 z.void() 로 받으면 실패한다', async () => {
        await expect(parseApiResponse(Response.json({ success: true, data: { id: 1 } }), z.void())).rejects.toMatchObject({
            code: 'INVALID_RESPONSE',
        })
        expect(await parseApiResponse(Response.json({ success: true, data: { id: 1 } }), createApiDataSchema(z.unknown()))).toEqual({ id: 1 })
    })

    test('계약과 다르면 INVALID_RESPONSE 와 500 이고 이유를 기록한다', async () => {
        const response = Response.json({ success: true, data: { id: 'secret-value' } })

        await expect(parseApiResponse(response, dataSchema)).rejects.toMatchObject({ code: 'INVALID_RESPONSE', status: 500 })
        expect(consoleError).toHaveBeenCalledTimes(1)
        expect(String(consoleError.mock.calls[0]?.[0])).toContain('id')
        expect(String(consoleError.mock.calls[0]?.[0])).not.toContain('secret-value')
    })

    test('기록에는 경로만 남기고 서버의 주소와 쿼리는 남기지 않는다', async () => {
        const setUrl = (response: Response) => Object.defineProperty(response, 'url', { value: 'http://10.0.0.1:9999/api/x?keyword=secret' })

        await expect(parseApiResponse(setUrl(Response.json({ success: true })), dataSchema)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
        await expect(parseApiResponse(setUrl(createBrokenResponse(new Error('cut'), 200)), dataSchema)).rejects.toMatchObject({ code: 'NETWORK' })

        const logs = consoleError.mock.calls.map(([text]) => String(text))
        expect(logs).toHaveLength(2)
        logs.forEach((text) => {
            expect(text).toContain('[api] /api/x ')
            expect(text).not.toMatch(/10\.0\.0\.1|secret/)
        })
    })

    test('JSON 이 아닌 200 은 z.void() 로도 통과하지 않는다', async () => {
        await expect(parseApiResponse(new Response('<html></html>'), z.void())).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
    })
})

describe('실패 응답', () => {
    test.each([
        [429, 'RATE_LIMITED', 'RATE_LIMITED'],
        [429, 'RATE_LIMIT_EXCEEDED', 'RATE_LIMITED'],
        [503, 'SERVICE_UNAVAILABLE', 'SERVICE_UNAVAILABLE'],
    ])('%d %s 의 Retry-After 를 details.retryAfterSeconds 로 넘기고 코드는 %s 다', async (status, sentCode, code) => {
        const response = Response.json({ success: false, error: { code: sentCode } }, { status, headers: { 'Retry-After': '30' } })

        await expect(parseApiResponse(response, dataSchema)).rejects.toMatchObject({ code, status, details: { retryAfterSeconds: 30 } })
    })

    test('서버의 코드, 문구, 상태를 그대로 넘긴다', async () => {
        const response = createFailure({ code: 'DRIVE_QUOTA_EXCEEDED', message: '용량을 넘었습니다' }, 413)

        await expect(parseApiResponse(response, dataSchema)).rejects.toMatchObject({
            name: 'ApiError',
            code: 'DRIVE_QUOTA_EXCEEDED',
            message: '용량을 넘었습니다',
            status: 413,
            details: undefined,
        })
    })

    test('상태가 200 이어도 success 가 false 면 오류다', async () => {
        await expect(parseApiResponse(createFailure({ code: 'FORBIDDEN', message: '권한 없음' }, 200), dataSchema)).rejects.toMatchObject({
            code: 'FORBIDDEN',
            status: 200,
        })
    })

    test('hub 의 fields 와 existing 을 details 에 담는다', async () => {
        const fields = [{ path: 'profile.email', reason: 'required' }]
        const response = createFailure({ code: 'VALIDATION_ERROR', message: '입력 오류', fields, existing: { id: 3 } }, 400)

        await expect(parseApiResponse(response, dataSchema)).rejects.toMatchObject({ details: { fields, existing: { id: 3 } } })
    })

    test('자체 API 의 details 는 한 겹 더 감싸지 않는다', async () => {
        const response = createFailure({ code: 'RATE_LIMITED', message: '많다', details: { limit: 60 } }, 429)

        await expect(parseApiResponse(response, dataSchema)).rejects.toMatchObject({ details: { limit: 60 } })
    })

    test('이전 hub 의 배열 오류는 VALIDATION_ERROR 다', async () => {
        await expect(parseApiResponse(createFailure([{ path: ['title'] }], 422), dataSchema)).rejects.toMatchObject({
            code: 'VALIDATION_ERROR',
            status: 422,
        })
    })

    test.each([
        [400, 'VALIDATION_ERROR'],
        [401, 'UNAUTHORIZED'],
        [403, 'FORBIDDEN'],
        [404, 'NOT_FOUND'],
        [409, 'CONFLICT'],
        [413, 'PAYLOAD_TOO_LARGE'],
        [429, 'RATE_LIMITED'],
        [500, 'INVALID_RESPONSE'],
        [502, 'SERVICE_UNAVAILABLE'],
        [503, 'SERVICE_UNAVAILABLE'],
        [504, 'SERVICE_UNAVAILABLE'],
    ])('코드 없는 %d 는 %s 이고 상태를 남긴다', async (status, code) => {
        await expect(parseApiResponse(new Response('<html>Bad Gateway</html>', { status }), dataSchema)).rejects.toMatchObject({
            code,
            message: code,
            status,
        })
    })

    test('빈 코드와 빈 문구는 없는 것으로 본다', async () => {
        await expect(parseApiResponse(createFailure({ code: '', message: '' }, 409), dataSchema)).rejects.toMatchObject({ code: 'CONFLICT' })
        await expect(parseApiResponse(createFailure({ code: 'BLOG_POST_CONFLICT', message: '' }, 409), dataSchema)).rejects.toMatchObject({
            code: 'BLOG_POST_CONFLICT',
            message: 'BLOG_POST_CONFLICT',
        })
    })
})

describe('본문을 읽다가 끊긴 응답', () => {
    test('성공 응답이면 NETWORK 다', async () => {
        await expect(parseApiResponse(createBrokenResponse(new TypeError('terminated'), 200), dataSchema)).rejects.toMatchObject({
            code: 'NETWORK',
            status: 0,
        })
        expect(consoleError).toHaveBeenCalledTimes(1)
    })

    test('실패 응답이면 받은 상태를 남긴다', async () => {
        await expect(parseApiResponse(createBrokenResponse(new TypeError('terminated'), 502), dataSchema)).rejects.toMatchObject({
            code: 'SERVICE_UNAVAILABLE',
            status: 502,
        })
    })

    test.each([200, 500])('상태가 %d 여도 취소했으면 AbortError 를 남긴다', async (status) => {
        const abortError = new DOMException('aborted', 'AbortError')

        await expect(parseApiResponse(createBrokenResponse(abortError, status), dataSchema)).rejects.toMatchObject({ name: 'AbortError' })
    })
})
