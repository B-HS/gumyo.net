import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { hashApiToken, type AuthenticatedDeveloperToken } from '@entities/trip/developer-api/token'
import { ApiError } from '@shared/api/api-error'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const TOKEN = 'trip_pat_handler-test'
const ROW: AuthenticatedDeveloperToken['token'] = {
    id: 'token-1',
    userId: 'user-1',
    tokenHash: hashApiToken(TOKEN),
    tokenPrefix: 'trip_pat_',
    tokenLast4: 'test',
    label: 'CI',
    scopes: ['trips:read'],
    expiresAt: null,
    lastUsedAt: null,
    revokedAt: null,
    createdAt: new Date(),
}
const RATE = { limit: 60, remaining: 59, reset: 1_800_000_000 }

const transaction = mock(async () => RATE)
void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({
        transaction,
        query: { developerApiToken: { findFirst: async () => ({ ...ROW, user: { banned: false } }) } },
        update: () => ({ set: () => ({ where: async () => undefined }) }),
    }),
}))

const {
    API_REQUEST_BODY_MAX_BYTES,
    developerApiResponse,
    etagForRevision,
    parseJson,
    parsePage,
    requireConfirmation,
    requireIdempotencyKey,
    requireIfMatch,
    withDeveloperApi,
} = await import('@entities/trip/developer-api/handler')

const API_URL = 'https://trip.test/api/v1/trips'
const REVISION = 3

const createRequest = (headers: Record<string, string> = {}) => new Request(API_URL, { headers })
const createApiRequest = () => createRequest({ authorization: `Bearer ${TOKEN}` })
const createBodyRequest = (body: BodyInit) => new Request(API_URL, { method: 'POST', body })
const readRateHeaders = ({ headers }: Response) =>
    ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset', 'Retry-After'].map((name) => headers.get(name))

beforeEach(() => {
    transaction.mockReset()
    transaction.mockResolvedValue(RATE)
})

describe('응답', () => {
    test('성공 응답에 남은 횟수와 받은 상태, 머리글을 담는다', async () => {
        const response = await withDeveloperApi(createApiRequest(), async () =>
            developerApiResponse({ id: 1 }, { status: 201, headers: { ETag: '"a"' } }),
        )

        expect([response.status, response.headers.get('ETag'), await response.json()]).toEqual([201, '"a"', { success: true, data: { id: 1 } }])
        expect(readRateHeaders(response)).toEqual(['60', '59', '1800000000', null])
    })

    test('감싸지 않은 값은 200 이다', async () => {
        const response = await withDeveloperApi(createApiRequest(), async ({ auth }) => ({ userId: auth.userId }))
        expect([response.status, await response.json()]).toEqual([200, { success: true, data: { userId: 'user-1' } }])
    })

    test('토큰이 없으면 처리하지 않고 401 이다', async () => {
        const handler = mock(async () => null)
        const response = await withDeveloperApi(createRequest(), handler)

        expect([response.status, await response.json()]).toEqual([
            401,
            { success: false, error: { code: 'UNAUTHORIZED', message: 'error.invalidApiToken' } },
        ])
        expect(handler).not.toHaveBeenCalled()
    })

    test('횟수를 넘으면 처리하지 않고 429 와 기다릴 시간을 준다', async () => {
        const details = { retryAfter: 12, limit: 60, reset: 1_800_000_000 }
        transaction.mockRejectedValue(new ApiError('RATE_LIMITED', 'error.rateLimited', { details }))
        const handler = mock(async () => null)
        const response = await withDeveloperApi(createApiRequest(), handler)

        expect([response.status, await response.json()]).toEqual([
            429,
            { success: false, error: { code: 'RATE_LIMITED', message: 'error.rateLimited', details } },
        ])
        expect(readRateHeaders(response)).toEqual(['60', '0', '1800000000', '12'])
        expect(handler).not.toHaveBeenCalled()
    })

    test('예상하지 못한 오류는 원문을 숨긴다', async () => {
        spyOn(console, 'error').mockImplementation(() => undefined)
        const response = await withDeveloperApi(createApiRequest(), async () => Promise.reject(new Error('비밀')))
        expect([response.status, await response.json()]).toEqual([
            500,
            { success: false, error: { code: 'INTERNAL_ERROR', message: 'error.internal' } },
        ])
    })
})

describe('요청 확인', () => {
    test('쪽 번호와 크기는 정해진 범위의 양의 정수다', () => {
        const parse = (query: string) => parsePage(new Request(`${API_URL}${query}`))
        expect(parse('')).toEqual({ page: 1, pageSize: 20 })
        expect(parse('?page=2&page_size=50')).toEqual({ page: 2, pageSize: 50 })
        for (const query of ['?page=2.5', '?page=0', '?page=1000001', '?page_size=101']) expect(() => parse(query)).toThrow('error.invalidPagination')
    })

    test('확인 머리글과 지금 revision 의 ETag 가 있어야 한다', () => {
        const request = createRequest({ 'x-trip-confirm': 'delete', 'if-match': etagForRevision(REVISION) })
        expect(() => requireConfirmation(request, 'delete')).not.toThrow()
        expect(() => requireConfirmation(request, 'replace')).toThrow('error.confirmationRequired')
        expect(() => requireIfMatch(request, REVISION)).not.toThrow()
        expect(() => requireIfMatch(request, REVISION + 1)).toThrow(expect.objectContaining({ status: 412 }))
        expect(() => requireIfMatch(createRequest(), REVISION)).toThrow(expect.objectContaining({ status: 428 }))
    })

    test('멱등 키는 1자에서 255자다', () => {
        expect(requireIdempotencyKey(createRequest({ 'idempotency-key': ' a ' }))).toBe('a')
        for (const key of ['', 'a'.repeat(256)]) {
            expect(() => requireIdempotencyKey(createRequest({ 'idempotency-key': key }))).toThrow('error.idempotencyKeyRequired')
        }
    })
})

describe('본문', () => {
    test('1 MiB 까지 읽고 넘으면 413 이다', async () => {
        const atLimit = JSON.stringify('x'.repeat(API_REQUEST_BODY_MAX_BYTES - 2))

        expect(API_REQUEST_BODY_MAX_BYTES).toBe(1_048_576)
        expect(await parseJson(createBodyRequest(atLimit))).toHaveLength(API_REQUEST_BODY_MAX_BYTES - 2)
        await expect(parseJson(createBodyRequest(`${atLimit} `))).rejects.toMatchObject({
            code: 'PAYLOAD_TOO_LARGE',
            status: 413,
            message: 'error.requestTooLarge',
        })
    })

    test('JSON 이 아니면 공개한 오류 코드를 지킨다', async () => {
        await expect(parseJson(createBodyRequest('{'))).rejects.toMatchObject({ code: 'VALIDATION_ERROR', status: 400, message: 'error.invalidJson' })
    })
})
