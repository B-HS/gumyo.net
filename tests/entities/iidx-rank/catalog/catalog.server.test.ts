import { afterAll, expect, mock, test } from 'bun:test'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })

type CacheOptions = { revalidate: number; tags?: string[] }

const entries = new Map<string, string>()
const readOptions = mock((options: CacheOptions) => options)
mock.module('next/cache', () => ({
    unstable_cache: (load: () => Promise<unknown>, keyParts: string[], options: CacheOptions) => async () => {
        readOptions(options)
        const key = keyParts.join('/')
        const value = entries.get(key) ?? JSON.stringify(await load())
        entries.set(key, value)
        const cached: unknown = JSON.parse(value)
        return cached
    },
}))

const { getCatalog, getCatalogForShell } = await import('@entities/iidx-rank/catalog/catalog.server')
const { catalogSource } = await import('@shared/iidx-rank/server/db/catalog-schema')

afterAll(close)

const saveSource = (revision: number, chartCount: number) => {
    const values = { id: 'primary', url: 'https://example.com/', fetchedAt: '2026-12-25T00:00:00.000Z', revision, chartCount }
    return db.insert(catalogSource).values(values).onConflictDoUpdate({ target: catalogSource.id, set: values })
}

test('동기화 번호가 같으면 저장된 값을 쓰고 오르면 새로 읽는다', async () => {
    await saveSource(1, 1)
    expect((await getCatalog()).source.chartCount).toBe(1)

    await saveSource(1, 2)
    expect((await getCatalog()).source.chartCount).toBe(1)

    await saveSource(2, 3)
    expect((await getCatalog()).source.chartCount).toBe(3)
})

test('화면이 쓰는 목록은 태그를 만료할 때까지 5분 동안 저장된 값을 쓴다', async () => {
    readOptions.mockClear()
    await saveSource(3, 4)
    await getCatalogForShell()
    await saveSource(4, 5)

    expect((await getCatalogForShell()).source.chartCount).toBe(4)
    expect(readOptions).toHaveBeenCalledWith({ revalidate: 300, tags: ['catalog:list'] })

    entries.clear()
    expect((await getCatalogForShell()).source.chartCount).toBe(5)
})
