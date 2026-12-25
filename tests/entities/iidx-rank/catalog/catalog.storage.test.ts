import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { respondFromFixtures } from '@tests/support/iidx-rank/catalog-source'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })

const { CatalogSyncCooldownError, readCatalog, readCatalogState, syncCatalogFromSource } = await import('@entities/iidx-rank/catalog/catalog.storage')
const { catalogCharts, catalogSource } = await import('@shared/iidx-rank/server/db/catalog-schema')

const OVERSIZED_CHUNK = new Uint8Array(600_000)
const FAILURE_DEADLINE_MS = 1_000

const originalFetch = globalThis.fetch
const fetchSource = mock<(url: string, init?: RequestInit) => Promise<Response>>(respondFromFixtures)
globalThis.fetch = Object.assign((input: string | URL | Request, init?: RequestInit) => fetchSource(String(input), init), {
    preconnect: originalFetch.preconnect,
})

const endCooldown = () => db.update(catalogSource).set({ lastAttemptAt: null })

const createEndlessBody = (firstChunks: Uint8Array[]) =>
    new ReadableStream<Uint8Array>({
        start: (controller) => firstChunks.forEach((chunk) => controller.enqueue(chunk)),
        cancel: () => new Promise(() => {}),
    })

beforeEach(async () => {
    fetchSource.mockReset()
    fetchSource.mockImplementation(respondFromFixtures)
    await db.delete(catalogCharts)
    await db.delete(catalogSource)
})
afterAll(() => {
    globalThis.fetch = originalFetch
    close()
})

test('저장한 곡이 없으면 빈 목록이다', async () => {
    expect(await readCatalog()).toMatchObject({ charts: [], source: { status: 'empty', chartCount: 0, fetchedAt: null } })
})

test('원본의 666곡을 저장하고 두 번 저장해도 같다', async () => {
    await syncCatalogFromSource()
    const first = await readCatalog()
    await endCooldown()
    await syncCatalogFromSource()
    const second = await readCatalog()

    expect(first.charts).toHaveLength(666)
    expect(first.source).toMatchObject({ status: 'ready', chartCount: 666, updatedAt: '2026-09-24' })
    expect(second.charts).toEqual(first.charts)
    expect((await readCatalogState()).revision).toBe(2)
})

test('원본에서 빠진 곡은 지우지 않고 목록에서만 뺀다', async () => {
    await db.insert(catalogCharts).values({
        id: `chart-${'0'.repeat(32)}`,
        title: '빠진 곡',
        difficulty: 'A',
        version: '1st',
        normalPersonal: false,
        hardPersonal: false,
    })
    await syncCatalogFromSource()

    expect((await readCatalog()).charts.some(({ title }) => title === '빠진 곡')).toBe(false)
    expect(await db.$count(catalogCharts)).toBe(667)
})

test('60초 안의 두 번째 동기화는 원본을 읽지 않고 거절한다', async () => {
    await syncCatalogFromSource()
    fetchSource.mockClear()

    await expect(syncCatalogFromSource()).rejects.toBeInstanceOf(CatalogSyncCooldownError)
    expect(fetchSource).not.toHaveBeenCalled()
})

test('함께 부른 동기화는 원본을 한 번만 읽는다', async () => {
    const [first, second] = await Promise.all([syncCatalogFromSource(), syncCatalogFromSource()])

    expect(second).toEqual(first)
    expect(fetchSource).toHaveBeenCalledTimes(3)
})

test.each([
    ['500', 500, []],
    ['1MB 초과', 200, [OVERSIZED_CHUNK, OVERSIZED_CHUNK]],
])('원본이 %s 로 답하고 본문을 끝내지 않아도 바로 실패하고 저장된 곡을 남긴다', async (_, status, chunks) => {
    await syncCatalogFromSource()
    await endCooldown()
    const signals: (AbortSignal | null | undefined)[] = []
    fetchSource.mockImplementation(async (_url: string, init?: RequestInit) => {
        signals.push(init?.signal)
        return new Response(createEndlessBody(chunks), { status })
    })
    const startedAt = performance.now()

    await expect(syncCatalogFromSource()).rejects.toThrow('원본')
    expect(performance.now() - startedAt).toBeLessThan(FAILURE_DEADLINE_MS)
    expect(signals.map((signal) => signal?.aborted)).toEqual([true, true, true])
    expect((await readCatalog()).charts).toHaveLength(666)
})
