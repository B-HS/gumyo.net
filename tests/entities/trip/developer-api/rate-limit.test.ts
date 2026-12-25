import { beforeEach, describe, expect, mock, test } from 'bun:test'

type Counter = { windowStartedAt: Date; requestCount: number }

const store: { row: Counter | null } = { row: null }

const tx = {
    insert: () => ({
        values: (row: Counter) => ({
            onDuplicateKeyUpdate: async () => {
                store.row ??= row
            },
        }),
    }),
    select: () => ({ from: () => ({ where: () => ({ limit: () => ({ for: async () => [store.row] }) }) }) }),
    update: () => ({
        set: (values: Counter) => ({
            where: async () => {
                store.row = values
            },
        }),
    }),
}

void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({ transaction: async (run: (transaction: typeof tx) => Promise<unknown>) => run(tx) }),
}))

const { checkDeveloperApiRateLimit, rateLimitBucket, rateLimitValue } = await import('@entities/trip/developer-api/rate-limit')

beforeEach(() => {
    store.row = null
})

describe('공개 API 의 횟수 제한', () => {
    test('읽기는 1분에 60회, 쓰기는 20회다', () => {
        expect(['GET', 'HEAD', 'POST', 'PUT', 'DELETE'].map(rateLimitBucket)).toEqual(['read', 'read', 'write', 'write', 'write'])
        expect(rateLimitValue('read')).toBe(60)
        expect(rateLimitValue('write')).toBe(20)
    })

    test('상한까지 줄어들고 넘으면 429 와 기다릴 시간을 준다', async () => {
        const remaining: number[] = []
        for (let count = 0; count < rateLimitValue('write'); count += 1) remaining.push((await checkDeveloperApiRateLimit('token', 'POST')).remaining)

        expect([remaining[0], remaining.at(-1)]).toEqual([19, 0])
        await expect(checkDeveloperApiRateLimit('token', 'POST')).rejects.toMatchObject({
            code: 'RATE_LIMITED',
            status: 429,
            details: { limit: 20, retryAfter: 60, reset: expect.any(Number) },
        })
    })

    test('1분이 지나면 처음부터 센다', async () => {
        store.row = { windowStartedAt: new Date(Date.now() - 60_000), requestCount: 60 }

        expect((await checkDeveloperApiRateLimit('token', 'GET')).remaining).toBe(59)
        expect(store.row.requestCount).toBe(1)
    })
})
