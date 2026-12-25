import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { notFound, redirect } from 'next/navigation'
import { z } from 'zod'
import { ApiError } from '@shared/api/api-error'
import { createEnv } from '@shared/server/create-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createRouteErrorHandler, errorResponse, successResponse } = await import('@shared/server/route-handler')

const PRIVATE_NO_STORE = 'private, no-store'
const REQUEST = new Request('https://trip.test/api/trips')

const consoleError = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => {
    consoleError.mockClear()
})

const withErrors = createRouteErrorHandler({
    messages: {
        VALIDATION_ERROR: 'error.invalidInput',
        UNAUTHORIZED: 'error.unauthorized',
        PRECONDITION_FAILED: 'error.staleResource',
        PRECONDITION_REQUIRED: 'error.ifMatchRequired',
        UPLOAD_NOT_CONFIGURED: 'error.uploadNotConfigured',
        INTERNAL_ERROR: 'error.internal',
    },
})

const respondTo = async (createError: () => unknown) => {
    const response = await withErrors(async () => {
        throw createError()
    })(REQUEST, undefined)

    return { status: response.status, body: await response.json(), cacheControl: response.headers.get('cache-control') }
}

describe('응답 만들기', () => {
    test('성공은 봉투에 담아 200 으로 답하고 저장하지 않게 한다', async () => {
        const response = successResponse({ id: 1 })

        expect([response.status, await response.json()]).toEqual([200, { success: true, data: { id: 1 } }])
        expect(response.headers.get('cache-control')).toBe(PRIVATE_NO_STORE)
    })

    test('오류의 기본 상태는 400 이고 저장하지 않게 한다', async () => {
        const response = errorResponse('INVALID_INPUT', '입력값이 올바르지 않습니다.')

        expect([response.status, await response.json()]).toEqual([
            400,
            { success: false, error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다.' } },
        ])
        expect(response.headers.get('cache-control')).toBe(PRIVATE_NO_STORE)
    })

    test('상태와 머리글을 넘기면 기본값 대신 쓴다', () => {
        const created = successResponse({}, 201, { 'Cache-Control': 'public, max-age=300' })
        const limited = errorResponse('RATE_LIMITED', '', 429, { 'Retry-After': '5' })

        expect([created.status, created.headers.get('cache-control')]).toEqual([201, 'public, max-age=300'])
        expect([limited.status, limited.headers.get('retry-after'), limited.headers.has('cache-control')]).toEqual([429, '5', false])
    })
})

describe('오류를 응답으로 바꾸기', () => {
    test('성공한 응답과 인자를 그대로 넘긴다', async () => {
        const response = new Response('ok')
        const handler = withErrors(async (request: Request, context: { params: Promise<{ id: string }> }) => {
            expect([request, await context.params]).toEqual([REQUEST, { id: '3' }])
            return response
        })

        expect(await handler(REQUEST, { params: Promise.resolve({ id: '3' }) })).toBe(response)
    })

    test.each([
        ['UNAUTHORIZED', undefined, 401, 'error.unauthorized'],
        ['PRECONDITION_FAILED', undefined, 412, 'error.staleResource'],
        ['PRECONDITION_REQUIRED', undefined, 428, 'error.ifMatchRequired'],
        ['UPLOAD_NOT_CONFIGURED', 503, 503, 'error.uploadNotConfigured'],
        ['NOT_IN_TABLE', 409, 409, 'NOT_IN_TABLE'],
        ['NETWORK', undefined, 503, 'NETWORK'],
        ['REFUSED_WITH_OK', 200, 500, 'REFUSED_WITH_OK'],
    ])('문구 없이 던진 %s 는 사이트의 문구와 오류의 상태로 답한다', async (code, thrownStatus, status, message) => {
        const result = await respondTo(() => new ApiError(code, undefined, { status: thrownStatus }))

        expect(result).toEqual({ status, body: { success: false, error: { code, message } }, cacheControl: PRIVATE_NO_STORE })
        expect(consoleError).not.toHaveBeenCalled()
    })

    test('오류에 적은 문구와 자세한 값은 그대로 보낸다', async () => {
        const { body } = await respondTo(() => new ApiError('NOT_FOUND', 'error.tripNotFound', { details: { tripId: 'a' } }))

        expect(body).toEqual({ success: false, error: { code: 'NOT_FOUND', message: 'error.tripNotFound', details: { tripId: 'a' } } })
    })

    test('입력 검사의 첫 문구를 400 으로 보낸다', async () => {
        const schema = z.object({ title: z.string().min(1, 'validation.titleRequired'), days: z.number('validation.daysRequired') })
        const { status, body } = await respondTo(() => schema.safeParse({ title: '' }).error)

        expect([status, body.error]).toEqual([400, { code: 'VALIDATION_ERROR', message: 'validation.titleRequired' }])
    })

    test('이유가 없는 입력 오류에는 사이트의 문구를 쓴다', async () => {
        const { body } = await respondTo(() => new z.ZodError([]))

        expect(body.error).toEqual({ code: 'VALIDATION_ERROR', message: 'error.invalidInput' })
    })

    test('모르는 오류는 기록하고 내용을 보내지 않는다', async () => {
        const error = new TypeError('secret detail')
        const { status, body } = await respondTo(() => error)

        expect([status, body.error]).toEqual([500, { code: 'INTERNAL_ERROR', message: 'error.internal' }])
        expect(consoleError.mock.lastCall).toContain(error)
    })

    test('빠진 환경변수는 입력 오류가 아니라 서버 오류이고 이름은 기록에만 남는다', async () => {
        const response = await withErrors(async () => successResponse(createEnv('ROUTE_HANDLER_TEST_', { SECRET: z.string() })()))(REQUEST, undefined)

        expect([response.status, (await response.json()).error]).toEqual([500, { code: 'INTERNAL_ERROR', message: 'error.internal' }])
        expect(consoleError.mock.lastCall?.join(' ')).toContain('ROUTE_HANDLER_TEST_SECRET')
    })

    test('redirect 와 notFound 는 다시 던진다', async () => {
        const handle = (navigate: () => never) => withErrors(async () => navigate())(REQUEST, undefined)

        await expect(handle(() => redirect('/login'))).rejects.toMatchObject({ digest: expect.stringContaining('NEXT_REDIRECT') })
        await expect(handle(() => notFound())).rejects.toMatchObject({ digest: expect.stringContaining('404') })
    })
})
