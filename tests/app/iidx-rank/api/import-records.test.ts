import { afterAll, afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { createFakeNextCache } from '@tests/support/iidx-rank/fake-next-cache'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A, USER_B } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })
await createUserRows(db)

type Session = { user: { id: string; role: string } }

const nextCache = createFakeNextCache()
const getSession = mock<() => Promise<Session | null>>(async () => null)
mock.module('next/cache', () => nextCache.module)
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))

const { POST } = await import('@app/sites/iidx-rank/api/import/records/route')
const { GET } = await import('@app/sites/iidx-rank/api/import/status/route')
const { IMPORT_MAX_BODY_BYTES } = await import('@shared/iidx-rank/constants/eamusement')
const { catalogCharts } = await import('@shared/iidx-rank/server/db/catalog-schema')
const { userRecord, userRecordHistory } = await import('@shared/iidx-rank/server/db/checker-schema')
const { eamusementImport } = await import('@shared/iidx-rank/server/db/eamusement-schema')

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const EXTENSION_ORIGIN = FIXED_ENV.IIDX_EXTENSION_ORIGINS
const CHART_ID = `chart-${'a'.repeat(32)}`
const INPUT = {
    version: 2,
    kind: 'iidx-rank-import',
    generatedAt: '2026-12-20T00:00:00.000Z',
    gameVersion: 33,
    style: 0,
    player: null,
    notesRadar: null,
    charts: [{ chartId: CHART_ID, title: 'AA', difficulty: 'A', level: 12, lamp: 'HARD', scoreGrade: 'AA', exScore: 3000, missCount: 12 }],
}
await db.insert(catalogCharts).values({ id: CHART_ID, title: 'AA', difficulty: 'A', version: '1', normalPersonal: false, hardPersonal: false })

const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const post = (body: object, headers: Record<string, string> = {}) =>
    POST(
        new Request(`${ORIGIN}/api/import/records`, {
            method: 'POST',
            headers: { 'Origin': ORIGIN, 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify(body),
        }),
    )
const readFailure = async (response: Response) => {
    const body: { error: { code: string } } = await response.json()
    return [response.status, body.error.code]
}

beforeEach(async () => {
    await db.delete(userRecordHistory)
    await db.delete(userRecord)
    await db.delete(eamusementImport)
    nextCache.revalidateTag.mockClear()
    getSession.mockResolvedValue({ user: { id: USER_A, role: 'user' } })
})
afterEach(() => {
    consoleError.mockClear()
})
afterAll(close)

test.each([
    ['사이트', {}, 'file'],
    ['확장이 넘긴 사이트 화면', { 'X-Import-Channel': 'extension', 'X-Viewer-Id': USER_A }, 'extension'],
    ['확장 프로그램', { Origin: EXTENSION_ORIGIN }, 'extension'],
])('%s 의 요청을 저장하고 캐시를 만료한다', async (_, headers, channel) => {
    const response = await post(INPUT, headers)

    expect([response.status, response.headers.get('Cache-Control')]).toEqual([200, 'private, no-store'])
    expect(await response.json()).toMatchObject({ success: true, data: { channel, changedCount: 1, unmatched: [] } })
    expect(await db.select().from(userRecord)).toMatchObject([{ userId: USER_A, lamp: 'HARD' }])
    expect(nextCache.revalidateTag.mock.calls).toEqual([
        [`user:${USER_A}:records`, { expire: 0 }],
        ['users:recent', { expire: 0 }],
    ])
    expect(await (await GET()).json()).toMatchObject({ success: true, data: { latest: { channel, changedCount: 1 } } })
})

test('다른 계정의 화면이 보낸 가져오기는 409 이고 기록이 바뀌지 않는다', async () => {
    expect(await readFailure(await post(INPUT, { 'X-Viewer-Id': USER_B }))).toEqual([409, 'VIEWER_CHANGED'])
    expect(await db.$count(userRecord)).toBe(0)
    expect(await db.$count(eamusementImport)).toBe(0)
})

test('다른 출처, 비로그인, 틀린 본문을 거절한다', async () => {
    expect(await readFailure(await post(INPUT, { Origin: 'https://evil.example' }))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])
    expect(await readFailure(await post(INPUT, { Origin: `chrome-extension://${'b'.repeat(32)}` }))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])
    expect(await readFailure(await post(INPUT, { 'Content-Type': 'text/plain' }))).toEqual([415, 'UNSUPPORTED_MEDIA_TYPE'])
    expect(await readFailure(await post({ ...INPUT, memo: 'a'.repeat(IMPORT_MAX_BODY_BYTES) }))).toEqual([413, 'PAYLOAD_TOO_LARGE'])
    expect(await readFailure(await post({ ...INPUT, version: 1 }))).toEqual([400, 'INVALID_INPUT'])
    expect(await readFailure(await post({ ...INPUT, style: 1 }))).toEqual([400, 'UNSUPPORTED_STYLE'])

    getSession.mockResolvedValue(null)
    expect(await readFailure(await post(INPUT))).toEqual([401, 'AUTH_REQUIRED'])
    expect(await readFailure(await GET())).toEqual([401, 'AUTH_REQUIRED'])
    expect(await db.$count(eamusementImport)).toBe(0)
})

test('10초 안의 두 번째 가져오기는 429 이다', async () => {
    await post(INPUT)

    expect(await readFailure(await post(INPUT))).toEqual([429, 'IMPORT_COOLDOWN'])
})

test('세션을 읽지 못하면 503, 저장소가 실패하면 500 이고 이유를 한 번씩 기록한다', async () => {
    await db.run('alter table eamusement_import rename to import_away')
    const storageFailures = [await readFailure(await post(INPUT)), await readFailure(await GET())]
    await db.run('alter table import_away rename to eamusement_import')
    getSession.mockRejectedValue(new Error('database is down'))

    expect(storageFailures).toEqual([
        [500, 'INTERNAL_ERROR'],
        [500, 'INTERNAL_ERROR'],
    ])
    expect(await readFailure(await post(INPUT))).toEqual([503, 'AUTH_UNAVAILABLE'])
    expect(await readFailure(await GET())).toEqual([503, 'AUTH_UNAVAILABLE'])
    expect(consoleError).toHaveBeenCalledTimes(4)
})
