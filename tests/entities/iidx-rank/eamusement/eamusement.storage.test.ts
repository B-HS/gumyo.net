import { afterAll, beforeEach, expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A, USER_B } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })
await createUserRows(db)

const { ImportInputSchema } = await import('@entities/iidx-rank/eamusement/eamusement.dto')
const { getImportStatus } = await import('@entities/iidx-rank/eamusement/eamusement.server')
const { writeImport } = await import('@entities/iidx-rank/eamusement/eamusement.storage')
const { IMPORT_COOLDOWN_MS } = await import('@shared/iidx-rank/constants/eamusement')
const { catalogCharts } = await import('@shared/iidx-rank/server/db/catalog-schema')
const { userRecord, userRecordHistory, userRecordRevision } = await import('@shared/iidx-rank/server/db/checker-schema')
const { eamusementImport } = await import('@shared/iidx-rank/server/db/eamusement-schema')

const CHART_COUNT = 250
const GENERATED_AT = '2026-12-20T00:00:00.000Z'
const PLAYER = { djName: 'TEST', iidxId: '0000-0000', danRank: '10', djPoint: 1.5, playCountSp: 3, playCountDp: 0 }
const CHARTS = Array.from({ length: CHART_COUNT }, (_, index) => ({ id: `chart-${index.toString(16).padStart(32, '0')}`, title: `곡 ${index}` }))
await db
    .insert(catalogCharts)
    .values(CHARTS.map((chart) => ({ ...chart, difficulty: 'A', version: '1', normalPersonal: false, hardPersonal: false })))

const createInput = (overrides: object = {}) =>
    ImportInputSchema.parse({
        version: 2,
        kind: 'iidx-rank-import',
        generatedAt: GENERATED_AT,
        gameVersion: 33,
        style: 0,
        player: PLAYER,
        notesRadar: null,
        charts: CHARTS.map(({ id, title }) => ({
            chartId: id,
            title,
            difficulty: 'A',
            level: 12,
            lamp: 'HARD',
            scoreGrade: 'AA',
            exScore: 3000,
            missCount: 12,
        })),
        ...overrides,
    })
const endCooldown = () => db.update(eamusementImport).set({ createdAt: new Date(Date.now() - IMPORT_COOLDOWN_MS).toISOString() })
const countRows = async () => ({
    records: await db.$count(userRecord),
    history: await db.$count(userRecordHistory),
    imports: await db.$count(eamusementImport),
    revisions: await db.$count(userRecordRevision),
})

beforeEach(async () => {
    await db.delete(userRecordHistory)
    await db.delete(userRecord)
    await db.delete(userRecordRevision)
    await db.delete(eamusementImport)
})
afterAll(close)

test('여러 묶음으로 나뉘는 기록과 이력을 모두 저장하고 메모와 다른 사용자의 기록을 남긴다', async () => {
    const existing = { chartId: CHARTS[0].id, lamp: 'EASY', memo: '메모', updatedAt: '2026-12-01T00:00:00.000Z' }
    await db.insert(userRecord).values([
        { ...existing, userId: USER_A },
        { ...existing, userId: USER_B },
    ])
    const outcome = await writeImport(USER_A, 'file', createInput())

    expect(outcome).toMatchObject({
        status: 'IMPORTED',
        result: { receivedCount: CHART_COUNT, matchedCount: CHART_COUNT, changedCount: CHART_COUNT },
    })
    expect(await countRows()).toEqual({ records: CHART_COUNT + 1, history: CHART_COUNT, imports: 1, revisions: 1 })
    const saved = await db.select().from(userRecord).where(eq(userRecord.chartId, CHARTS[0].id)).orderBy(userRecord.userId)
    expect(saved).toMatchObject([
        { userId: USER_A, lamp: 'HARD', exScore: 3000, memo: '메모', source: 'eamusement', updatedAt: GENERATED_AT },
        { userId: USER_B, lamp: 'EASY', exScore: null, memo: '메모', source: 'manual', updatedAt: existing.updatedAt },
    ])
})

test('이력을 쓰다가 실패하면 기록과 가져오기 이력까지 아무것도 남지 않는다', async () => {
    await db.run(
        `create trigger reject_last_history before insert on user_record_history when new.chart_id = '${CHARTS[CHART_COUNT - 1].id}' begin select raise(abort, 'history failed'); end`,
    )

    try {
        await expect(writeImport(USER_A, 'file', createInput())).rejects.toThrow()
    } finally {
        await db.run('drop trigger reject_last_history')
    }

    expect(await countRows()).toEqual({ records: 0, history: 0, imports: 0, revisions: 0 })
})

test('10초 안에 다시 가져오면 저장하지 않고 다른 사용자는 막지 않는다', async () => {
    await writeImport(USER_A, 'file', createInput({ charts: [] }))

    expect(await writeImport(USER_A, 'file', createInput())).toEqual({ status: 'COOLDOWN' })
    expect((await countRows()).records).toBe(0)
    expect((await writeImport(USER_B, 'file', createInput({ charts: [] }))).status).toBe('IMPORTED')

    await endCooldown()
    expect((await writeImport(USER_A, 'file', createInput({ charts: [] }))).status).toBe('IMPORTED')
})

test('상태는 가장 최근의 가져오기이고 플레이어 정보가 없으면 앞의 것을 쓴다', async () => {
    expect(await getImportStatus(USER_A)).toEqual({ latest: null })

    await writeImport(USER_A, 'extension', createInput())
    await endCooldown()
    await writeImport(USER_A, 'file', createInput({ player: null, charts: [] }))

    expect(await getImportStatus(USER_A)).toMatchObject({ latest: { channel: 'file', receivedCount: 0, player: PLAYER, notesRadar: null } })
    expect(await getImportStatus(USER_B)).toEqual({ latest: null })
})
