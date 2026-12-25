import { expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const createObjectStorage = mock((config: { timeoutMs?: number }) => config)
void mock.module('@shared/server/object-storage', () => ({ createObjectStorage }))
void mock.module('@shared/iidx-rank/server/env', () => ({
    getEnv: () => ({ R2_ACCESS_KEY: 'key-id', R2_SECRET_KEY: 'secret', R2_URL: 'https://storage.example.test/bucket' }),
}))

const { getIidxStorage } = await import('@shared/iidx-rank/server/storage')

test('저장소의 답을 기다리는 시간에 제한을 둔다', () => {
    getIidxStorage()

    expect(createObjectStorage.mock.calls[0]?.[0].timeoutMs).toBe(10_000)
})
