import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
    clearForecastCache,
    getForecastCache,
    getMyWeatherKeys,
    getWeatherKeys,
    getWeatherRequests,
    issueWeatherKey,
    revokeMyWeatherKey,
    revokeWeatherKey,
    updateWeatherKeyLimit,
} from '@entities/gumyo/weather/weather.api'
import { weatherKeyListQuerySchema, weatherRequestListQuerySchema } from '@entities/gumyo/weather/weather.schema'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const createdAt = '2026-12-25T00:30:00.000Z'
const key = { id: 1, name: '거실', dailyLimit: 1000, todayUsage: 12, expiresAt: null, lastUsedAt: createdAt, createdAt }
const pagination = { page: 1, limit: 30, total: 1, totalPages: 1 }

afterEach(() => mock.restore())

describe('날씨 키', () => {
    test('관리자 목록과 본인 목록을 읽는다', async () => {
        const owned = { ...key, userId: 'u1', userEmail: 'user@example.com' }
        const calls = stubHub(({ path }) =>
            path.includes('/admin/') ? Response.json({ success: true, data: [owned], pagination }) : createDataResponse([key]),
        )

        expect((await getWeatherKeys(parseListQuery(weatherKeyListQuerySchema, '?sort=usage&order=asc'))).data).toEqual([owned])
        expect(await getMyWeatherKeys()).toEqual([key])
        expect(calls.map(({ path }) => path)).toEqual(['/api/weather/admin/keys?sort=usage&order=asc&page=1', '/api/weather/keys'])
    })

    test('발급은 고른 값만 보내고 원문을 돌려준다', async () => {
        const issued = { key: 'secret', id: 1, name: null, dailyLimit: 1000, expiresAt: null, createdAt }
        const calls = stubHub(() => createDataResponse(issued))

        expect(await issueWeatherKey({ expiresInDays: 30 })).toEqual(issued)
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/weather/keys', body: { expiresInDays: 30 } })
    })

    test('폐기의 주소는 관리자와 본인이 다르다', async () => {
        const calls = stubHub(({ path }) => createDataResponse(path.includes('/admin/') ? { id: 1 } : { deleted: true }))

        await revokeWeatherKey(1)
        await revokeMyWeatherKey(1)
        expect(calls.map(({ method, path }) => [method, path])).toEqual([
            ['DELETE', '/api/weather/admin/keys/1'],
            ['DELETE', '/api/weather/keys/1'],
        ])
    })

    test('한도는 1부터 100,000까지의 정수만 보낸다', async () => {
        const calls = stubHub(() => createDataResponse({ updated: true }))

        await updateWeatherKeyLimit({ id: 1, dailyLimit: 100_000 })
        expect(calls[0]).toMatchObject({ method: 'PATCH', path: '/api/weather/keys/1/limit', body: { dailyLimit: 100_000 } })
        for (const dailyLimit of [0, 1.5, 100_001, Number.NaN]) await expect(updateWeatherKeyLimit({ id: 1, dailyLimit })).rejects.toThrow()
        expect(calls).toHaveLength(1)
    })
})

describe('날씨 요청 기록', () => {
    test('기간을 한국의 하루로 바꿔 읽고 가려진 값은 null 로 받는다', async () => {
        const row = {
            id: 9,
            keyId: null,
            keyName: null,
            userId: null,
            userEmail: null,
            endpoint: '/api/weather/current',
            nx: 60,
            ny: 127,
            statusCode: 200,
            durationMs: 0,
            errorCode: null,
            ip: null,
            createdAt,
        }
        const calls = stubHub(() => Response.json({ success: true, data: [row], pagination }))
        const query = parseListQuery(weatherRequestListQuerySchema, '?status=404&failedOnly=true&keyId=7&from=2026-12-25&to=2026-12-25')

        expect((await getWeatherRequests(query)).data).toEqual([row])
        expect(Object.fromEntries(new URLSearchParams(calls[0]?.path.split('?')[1]))).toEqual({
            status: '404',
            failedOnly: 'true',
            keyId: '7',
            from: '2026-12-25T00:00:00+09:00',
            to: '2026-12-25T23:59:59.999+09:00',
            page: '1',
        })
    })

    test('숫자가 아닌 키와 응답 코드는 조건에서 뺀다', () => {
        for (const value of ['', 'abc', '0', '-1', '1.5', '99999999999'])
            expect(parseListQuery(weatherRequestListQuerySchema, { keyId: value, status: value })).toEqual({ page: 1 })
    })
})

test('예보 캐시를 읽고 고른 격자만 또는 전부 비운다', async () => {
    const entry = { kind: 'ultra-short', nx: 60, ny: 127, baseDate: '20261225', baseTime: '0930', expiresAt: createdAt, isNoData: false }
    const calls = stubHub(({ method }) => createDataResponse(method === 'GET' ? { capacity: 500, entries: [entry] } : { removed: 1 }))

    expect((await getForecastCache()).entries).toHaveLength(1)
    expect(await clearForecastCache({ kind: 'ultra-short', nx: 60, ny: 127 })).toEqual({ removed: 1 })
    await clearForecastCache({})
    expect(calls.map(({ method, path }) => [method, path])).toEqual([
        ['GET', '/api/weather/admin/cache'],
        ['DELETE', '/api/weather/admin/cache?kind=ultra-short&nx=60&ny=127'],
        ['DELETE', '/api/weather/admin/cache'],
    ])
})
