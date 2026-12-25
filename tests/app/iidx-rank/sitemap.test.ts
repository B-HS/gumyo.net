import { afterAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { sql } from 'drizzle-orm'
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
const connection = mock(async () => {})
mock.module('next/cache', () => nextCache.module)
mock.module('next/server', () => ({ connection }))
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession: async () => null }))

const { default: sitemap } = await import('@app/sites/iidx-rank/sitemap')
const { boardPost } = await import('@shared/iidx-rank/server/db/board-schema')
const { userRecordRevision } = await import('@shared/iidx-rank/server/db/checker-schema')
const { userProfile } = await import('@shared/iidx-rank/server/db/profile-schema')
const { getSiteOrigin } = await import('@shared/server/site-origin')

const ORIGIN = getSiteOrigin('iidx-rank')
const POST_UPDATED_AT = '2026-12-20T00:00:00.000Z'
const PROFILE_UPDATED_AT = '2026-12-21T00:00:00.000Z'
const RECORDS_UPDATED_AT = '2026-12-22T00:00:00.000Z'
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const readKoreanEntries = async () =>
    (await sitemap()).filter(({ url, alternates }) => url === alternates?.languages?.ko).map(({ url, lastModified }) => [url, lastModified])

beforeEach(() => {
    nextCache.entries.clear()
    connection.mockClear()
})
afterAll(() => {
    consoleError.mockRestore()
    close()
})

test('글과 프로필이 없으면 고정 주소 다섯 개를 언어마다 넣는다', async () => {
    const entries = await sitemap()

    expect(connection).toHaveBeenCalledTimes(1)
    expect(entries.map(({ url }) => url)).toEqual(
        ['', '/table', '/privacy', '/board', '/users'].flatMap((path) => ['', '/ja', '/en'].map((prefix) => `${ORIGIN}${prefix}${path}`)),
    )
    expect(entries.every(({ lastModified }) => lastModified === undefined)).toBe(true)
    expect(entries[4]?.alternates?.languages).toEqual({
        'ko': `${ORIGIN}/table`,
        'ja': `${ORIGIN}/ja/table`,
        'en': `${ORIGIN}/en/table`,
        'x-default': `${ORIGIN}/table`,
    })
})

test('글과 공개 프로필을 수정 시각과 함께 넣고 비공개 프로필은 뺀다', async () => {
    const profile = { createdAt: PROFILE_UPDATED_AT, updatedAt: PROFILE_UPDATED_AT }
    await db.insert(userProfile).values([
        { ...profile, userId: USER_A, handle: 'player_a', isPublic: true },
        { ...profile, userId: USER_B, handle: 'player_b', isPublic: false },
    ])
    await db.insert(userRecordRevision).values({ userId: USER_A, revision: 1, updatedAt: RECORDS_UPDATED_AT })
    await db.insert(boardPost).values({
        id: 'post-1',
        authorId: USER_A,
        kind: 'general',
        title: '제목',
        content: '{}',
        createdAt: POST_UPDATED_AT,
        updatedAt: POST_UPDATED_AT,
    })

    expect(await readKoreanEntries()).toEqual([
        [ORIGIN, undefined],
        [`${ORIGIN}/table`, undefined],
        [`${ORIGIN}/privacy`, undefined],
        [`${ORIGIN}/board`, POST_UPDATED_AT],
        [`${ORIGIN}/users`, RECORDS_UPDATED_AT],
        [`${ORIGIN}/board/post-1`, POST_UPDATED_AT],
        [`${ORIGIN}/u/player_a`, RECORDS_UPDATED_AT],
    ])
})

test('DB 를 읽지 못하면 고정 주소만 돌려주지 않고 실패한다', async () => {
    await db.run(sql`DROP TABLE board_post`)

    await expect(sitemap()).rejects.toThrow()
    expect(Array.from(nextCache.entries.keys()).some((key) => key.includes('sitemap-posts'))).toBe(false)
})
