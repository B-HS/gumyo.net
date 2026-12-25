import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { createHash } from 'node:crypto'
import type { developerApiIdempotency } from '@shared/trip/server/db/schema/developer-api'

type Row = typeof developerApiIdempotency.$inferSelect

const EMPTY_ROW: Row = {
    tokenId: 'token',
    idempotencyKey: 'key',
    requestHash: 'hash',
    status: 'processing',
    claimNonce: 'other-nonce',
    response: null,
    responseStatus: null,
    responseHeaders: null,
    claimedAt: new Date(),
    completedAt: null,
}

const store: { row: Row | null } = { row: null }

const tx = {
    insert: () => ({
        values: (values: Partial<Row>) => ({
            onDuplicateKeyUpdate: async () => {
                store.row ??= { ...EMPTY_ROW, ...values }
            },
        }),
    }),
    select: () => ({ from: () => ({ where: () => ({ limit: () => ({ for: async () => [store.row] }) }) }) }),
    update: () => ({
        set: (values: Partial<Row>) => ({
            where: async () => {
                store.row = { ...EMPTY_ROW, ...store.row, ...values }
            },
        }),
    }),
}

const transaction = async <Result>(run: (transaction: typeof tx) => Promise<Result>) => {
    const before = store.row
    try {
        return await run(tx)
    } catch (error) {
        store.row = before
        throw error
    }
}

void mock.module('@shared/trip/server/db/client', () => ({ getDb: () => ({ transaction }) }))

const { requestFingerprint, runIdempotentMutation } = await import('@entities/trip/developer-api/idempotency')

const createMutation = () => {
    const afterCommit = mock(async () => undefined)
    return { afterCommit, mutation: mock(async () => ({ response: { id: 'trip-1' }, status: 201, headers: { ETag: '"1"' }, afterCommit })) }
}

beforeEach(() => {
    store.row = null
})

describe('요청의 지문', () => {
    const body = { title: 'Kyoto' }
    const expected = createHash('sha256').update('{"method":"POST","path":"/api/v1/trips","body":{"title":"Kyoto"}}').digest('hex')

    test.each(['/api/v1/trips', '/api/v1/trips?page=1', '/sites/trip/api/v1/trips'])('%s 의 지문은 공개 경로로 만든다', (path) => {
        expect(requestFingerprint(new Request(`https://trip.test${path}`, { method: 'POST' }), body)).toBe(expected)
    })
})

describe('같은 키로 다시 보낸 요청', () => {
    test('저장한 응답을 돌려주고 다시 저장하지 않는다', async () => {
        const { afterCommit, mutation } = createMutation()
        const first = await runIdempotentMutation('token', 'key', 'hash', mutation)
        const second = await runIdempotentMutation('token', 'key', 'hash', mutation)

        expect(first).toEqual({ response: { id: 'trip-1' }, status: 201, headers: { ETag: '"1"' } })
        expect(second).toEqual(first)
        expect(mutation).toHaveBeenCalledTimes(1)
        expect(afterCommit).toHaveBeenCalledTimes(1)
    })

    test.each([
        ['내용이 다르면', { status: 'completed', requestHash: 'other' }, 'error.idempotencyKeyConflict'],
        ['처리 중이면', { status: 'processing' }, 'error.idempotencyInProgress'],
    ] as const)('%s 거절하고 저장하지 않는다', async (_name, values, message) => {
        store.row = { ...EMPTY_ROW, ...values }
        const { mutation } = createMutation()

        await expect(runIdempotentMutation('token', 'key', 'hash', mutation)).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message })
        expect(mutation).not.toHaveBeenCalled()
    })

    test('10분 넘게 끝나지 않은 요청은 이어받는다', async () => {
        store.row = { ...EMPTY_ROW, claimedAt: new Date(Date.now() - 11 * 60 * 1000) }
        const { mutation } = createMutation()

        expect((await runIdempotentMutation('token', 'key', 'hash', mutation)).status).toBe(201)
        expect(store.row.status).toBe('completed')
    })

    test('저장에 실패하면 키를 남기지 않고 뒤처리도 하지 않는다', async () => {
        const { afterCommit, mutation } = createMutation()
        mutation.mockRejectedValueOnce(new Error('실패'))

        await expect(runIdempotentMutation('token', 'key', 'hash', mutation)).rejects.toThrow('실패')
        expect(store.row).toBeNull()
        expect(afterCommit).not.toHaveBeenCalled()
        expect((await runIdempotentMutation('token', 'key', 'hash', mutation)).status).toBe(201)
    })
})
