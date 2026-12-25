import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { createFakeNextCache } from '@tests/support/iidx-rank/fake-next-cache'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A, USER_B } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })
await createUserRows(db)

const nextCache = createFakeNextCache()
mock.module('next/cache', () => nextCache.module)

const { getChecker, upsertRecord } = await import('@entities/iidx-rank/checker/checker.server')
const { catalogCharts } = await import('@shared/iidx-rank/server/db/catalog-schema')
const { userRecord, userRecordHistory } = await import('@shared/iidx-rank/server/db/checker-schema')

const CHART_ID = `chart-${'a'.repeat(32)}`
await db.insert(catalogCharts).values({
    id: CHART_ID,
    title: 'AA',
    difficulty: 'SPA',
    version: '1',
    normalPersonal: false,
    hardPersonal: false,
})

beforeEach(async () => {
    await db.delete(userRecord)
    await db.delete(userRecordHistory)
    nextCache.entries.clear()
})
afterAll(close)

test('보내지 않은 메모와 등급은 지우지 않는다', async () => {
    await upsertRecord(USER_A, { chartId: CHART_ID, lamp: 'EASY', memo: '연습', scoreGrade: 'AA' })
    await upsertRecord(USER_A, { chartId: CHART_ID, lamp: 'HARD' })

    expect((await getChecker(USER_A)).records).toMatchObject([{ lamp: 'HARD', memo: '연습', scoreGrade: 'AA', source: 'manual' }])
})

test('메모만 바꾸면 이력이 늘지 않고 가져온 기록의 출처가 남는다', async () => {
    await db.insert(userRecord).values({
        userId: USER_A,
        chartId: CHART_ID,
        lamp: 'HARD',
        source: 'eamusement',
        updatedAt: '2026-12-01T00:00:00.000Z',
    })
    await upsertRecord(USER_A, { chartId: CHART_ID, lamp: 'HARD', memo: '메모' })
    expect(await db.select().from(userRecordHistory)).toEqual([])
    expect((await getChecker(USER_A)).records).toMatchObject([{ memo: '메모', source: 'eamusement' }])

    await upsertRecord(USER_A, { chartId: CHART_ID, lamp: 'EX_HARD' })
    expect(await db.select().from(userRecordHistory)).toMatchObject([{ userId: USER_A, lamp: 'EX_HARD', source: 'manual' }])
})

test('태그를 만료하지 않아도 저장하면 번호가 올라 새 값을 읽고 사용자의 값이 섞이지 않는다', async () => {
    await getChecker(USER_A)
    await getChecker(USER_B)
    await upsertRecord(USER_A, { chartId: CHART_ID, lamp: 'CLEAR' })

    expect(nextCache.revalidateTag).not.toHaveBeenCalled()
    expect((await getChecker(USER_A)).records).toMatchObject([{ lamp: 'CLEAR' }])
    expect(await getChecker(USER_B)).toEqual({ userId: USER_B, records: [] })
})

test('목록에서 빠진 차트는 저장하지 않는다', async () => {
    await db.update(catalogCharts).set({ isActive: false })
    const saved = await upsertRecord(USER_A, { chartId: CHART_ID, lamp: 'CLEAR' })
    await db.update(catalogCharts).set({ isActive: true })

    expect(saved).toBeNull()
    expect(await db.select().from(userRecord)).toEqual([])
})
