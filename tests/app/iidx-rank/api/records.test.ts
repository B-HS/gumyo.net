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

const { GET, PATCH } = await import('@app/sites/iidx-rank/api/records/route')
const { catalogCharts } = await import('@shared/iidx-rank/server/db/catalog-schema')
const { userRecord } = await import('@shared/iidx-rank/server/db/checker-schema')

const CHART_ID = `chart-${'a'.repeat(32)}`
const INPUT = { chartId: CHART_ID, lamp: 'HARD' }
await db.insert(catalogCharts).values({
    id: CHART_ID,
    title: 'AA',
    difficulty: 'SPA',
    version: '1',
    normalPersonal: false,
    hardPersonal: false,
})

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const signIn = (id: string) => getSession.mockResolvedValue({ user: { id, role: 'user' } })
const patch = (body: object, headers: Record<string, string> = {}) =>
    PATCH(
        new Request(`${ORIGIN}/api/records`, {
            method: 'PATCH',
            headers: { 'Origin': ORIGIN, 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify(body),
        }),
    )
const readFailure = async (response: Response) => {
    const body: { error: { code: string; message: string } } = await response.json()
    return { status: response.status, ...body.error }
}
const readLamps = async () => {
    const body: { data: { userId: string; records: { lamp: string }[] } } = await (await GET()).json()
    return [body.data.userId, ...body.data.records.map(({ lamp }) => lamp)]
}

beforeEach(async () => {
    await db.delete(userRecord)
    nextCache.entries.clear()
    nextCache.revalidateTag.mockClear()
    signIn(USER_A)
})
afterEach(() => {
    consoleError.mockClear()
})
afterAll(close)

test('저장한 직후의 조회가 새 값이고 다른 사용자에게 나오지 않는다', async () => {
    expect(await readLamps()).toEqual([USER_A])
    const response = await patch(INPUT)

    expect([response.status, response.headers.get('Cache-Control')]).toEqual([200, 'private, no-store'])
    expect(await readLamps()).toEqual([USER_A, 'HARD'])
    expect(nextCache.revalidateTag.mock.calls).toEqual([
        [`user:${USER_A}:records`, { expire: 0 }],
        ['users:recent', { expire: 0 }],
    ])

    signIn(USER_B)
    expect(await readLamps()).toEqual([USER_B])
})

test('다른 계정의 화면이 보낸 저장은 409 이고 저장되지 않는다', async () => {
    expect(await readFailure(await patch(INPUT, { 'X-Viewer-Id': USER_B }))).toMatchObject({ status: 409, code: 'VIEWER_CHANGED' })
    expect(await db.select().from(userRecord)).toEqual([])
    expect((await patch(INPUT, { 'X-Viewer-Id': USER_A })).status).toBe(200)
})

test('다른 출처, 비로그인, 틀린 본문, 없는 차트를 거절한다', async () => {
    expect(await readFailure(await patch(INPUT, { Origin: 'https://evil.example' }))).toMatchObject({ status: 403, code: 'ORIGIN_NOT_ALLOWED' })
    expect(await readFailure(await patch({ ...INPUT, lamp: 'NONE' }))).toMatchObject({ status: 400, code: 'INVALID_INPUT' })
    expect(await readFailure(await patch({ ...INPUT, chartId: `chart-${'b'.repeat(32)}` }))).toMatchObject({
        status: 400,
        code: 'CHART_UNAVAILABLE',
    })

    getSession.mockResolvedValue(null)
    expect(await readFailure(await patch(INPUT))).toMatchObject({ status: 401, code: 'AUTH_REQUIRED' })
    expect(await readFailure(await GET())).toMatchObject({ status: 401, code: 'AUTH_REQUIRED' })
    expect(await db.select().from(userRecord)).toEqual([])
})

test('세션을 읽지 못하면 503 이고 문장에 환경변수 이름이 없으며 이유를 한 번 기록한다', async () => {
    getSession.mockRejectedValue(new Error('database is down'))

    for (const send of [GET, () => patch(INPUT)]) {
        consoleError.mockClear()
        const failure = await readFailure(await send())
        expect(failure).toMatchObject({ status: 503, code: 'AUTH_UNAVAILABLE' })
        expect(failure.message).not.toMatch(/[A-Z]{2,}/)
        expect(consoleError).toHaveBeenCalledTimes(1)
    }
})

test('기록을 읽거나 저장하지 못하면 500 이고 이유를 한 번씩 기록한다', async () => {
    await db.run('alter table user_record_revision rename to revision_away')
    const failures = [await readFailure(await GET()), await readFailure(await patch(INPUT))]
    await db.run('alter table revision_away rename to user_record_revision')

    expect(failures).toMatchObject([
        { status: 500, code: 'INTERNAL_ERROR' },
        { status: 500, code: 'INTERNAL_ERROR' },
    ])
    expect(consoleError).toHaveBeenCalledTimes(2)
    expect(await db.select().from(userRecord)).toEqual([])
})
