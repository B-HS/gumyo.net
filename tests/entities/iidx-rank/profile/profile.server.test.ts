import { afterAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { eq, sql } from 'drizzle-orm'
import { createFakeStorage } from '@tests/support/iidx-rank/create-fake-storage'
import { createFakeNextCache } from '@tests/support/iidx-rank/fake-next-cache'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A, USER_B } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
const fake = createFakeStorage()
setFixedEnv({ IIDX_DATABASE_URL: url, ...fake.env })
await createUserRows(db)

const nextCache = createFakeNextCache()
mock.module('next/cache', () => nextCache.module)

const { getMyProfile, getProfile, getProfileRecords, getSitemapProfiles, getUserList, setProfileFollow, updateMyProfile } =
    await import('@entities/iidx-rank/profile/profile.server')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { catalogCharts } = await import('@shared/iidx-rank/server/db/catalog-schema')
const { userRecord, userRecordRevision } = await import('@shared/iidx-rank/server/db/checker-schema')
const { eamusementImport } = await import('@shared/iidx-rank/server/db/eamusement-schema')
const { uploadedFile } = await import('@shared/iidx-rank/server/db/file-schema')
const { userProfile } = await import('@shared/iidx-rank/server/db/profile-schema')

const TIMESTAMP = '2026-12-20T00:00:00.000Z'
const LATER = '2026-12-21T00:00:00.000Z'
const IIDX_ID = '1234-5678'
const CHART_IDS = [`chart-${'a'.repeat(32)}`, `chart-${'b'.repeat(32)}`, `chart-${'c'.repeat(32)}`]
const [PLAYED, UNPLAYED, INACTIVE] = CHART_IDS
const OLD_AVATAR = 'avatar/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png'
const NEW_AVATAR = 'avatar/4f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png'
const INPUT = { name: '새 이름', handle: 'player_a', bio: '소개', isPublic: true, avatarKey: null }
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const createFileRow = (key: string, ownerId: string) => ({
    key,
    ownerId,
    purpose: 'avatar' as const,
    contentType: 'image/png',
    size: 1,
    createdAt: TIMESTAMP,
})
const setProfile = (userId: string, values: Partial<typeof userProfile.$inferInsert>) =>
    db.update(userProfile).set(values).where(eq(userProfile.userId, userId))

await db.insert(catalogCharts).values(
    CHART_IDS.map((id) => ({
        id,
        title: id,
        difficulty: 'A',
        version: '1',
        normalPersonal: false,
        hardPersonal: false,
        isActive: id !== INACTIVE,
    })),
)
await db.insert(userRecord).values(
    CHART_IDS.map((chartId) => ({
        userId: USER_A,
        chartId,
        lamp: chartId === UNPLAYED ? 'NO_PLAY' : 'HARD',
        memo: '비공개 메모',
        updatedAt: TIMESTAMP,
    })),
)
await db.insert(eamusementImport).values({
    userId: USER_A,
    channel: 'file',
    djName: 'TEST',
    iidxId: IIDX_ID,
    gameVersion: 33,
    style: 0,
    generatedAt: TIMESTAMP,
    receivedCount: 1,
    matchedCount: 1,
    changedCount: 1,
    createdAt: TIMESTAMP,
})

beforeEach(async () => {
    nextCache.entries.clear()
    consoleError.mockClear()
    fake.objects.clear()
    await db.delete(userRecordRevision)
    await db.delete(uploadedFile)
    await db.delete(userProfile)
    await db.insert(userProfile).values([
        { userId: USER_A, handle: 'player_a', isPublic: true, createdAt: TIMESTAMP, updatedAt: TIMESTAMP },
        { userId: USER_B, handle: 'player_b', isPublic: true, createdAt: TIMESTAMP, updatedAt: TIMESTAMP },
    ])
    await db.update(user).set({ name: '홍길동' }).where(eq(user.id, USER_A))
})
afterAll(() => {
    close()
    fake.close()
})

test('비공개 프로필과 기록은 본인만 읽고 팔로우할 수 없다', async () => {
    await setProfile(USER_A, { isPublic: false })

    expect([await getProfile('player_a', null), await getProfile('player_a', USER_B), await getProfileRecords('player_a', USER_B)]).toEqual([
        null,
        null,
        null,
    ])
    expect(await setProfileFollow(USER_B, 'player_a', true)).toEqual({ status: 'NOT_FOUND' })
    expect(await getProfile('player_a', USER_A)).toMatchObject({ isOwner: true, isPublic: false })
    expect((await getProfileRecords('player_a', USER_A))?.records).toHaveLength(2)
})

test('공개 프로필과 기록에 게임 아이디, 이메일, 사용자 id, 메모가 없고 활성 보면만 센다', async () => {
    const profile = await getProfile('player_a', null)
    const records = await getProfileRecords('player_a', null)
    const body = JSON.stringify([profile, records])

    expect(profile).toMatchObject({ playedCount: 1, isOwner: false, eamusement: { djName: 'TEST', syncedAt: TIMESTAMP } })
    expect(records?.records.map(({ chartId }) => chartId)).toEqual([PLAYED, UNPLAYED].map(String))
    expect([IIDX_ID, 'a@example.com', USER_A, '비공개 메모'].filter((value) => body.includes(value))).toEqual([])
})

test('핸들이 겹치면 아무 값도 저장하지 않는다', async () => {
    expect(await updateMyProfile(USER_A, { ...INPUT, handle: 'player_b' })).toEqual({ status: 'HANDLE_TAKEN' })
    expect(await getMyProfile(USER_A)).toMatchObject({ handle: 'player_a', name: '홍길동', bio: '' })
})

test('남의 사진은 쓰지 못하고, 사진을 바꾸면 이전 파일만 지운다', async () => {
    await db.insert(uploadedFile).values([createFileRow(OLD_AVATAR, USER_A), createFileRow(NEW_AVATAR, USER_B)])
    await setProfile(USER_A, { avatarKey: OLD_AVATAR })
    expect(await updateMyProfile(USER_A, { ...INPUT, avatarKey: NEW_AVATAR })).toEqual({ status: 'AVATAR_NOT_OWNED' })
    expect(await getMyProfile(USER_A)).toMatchObject({ avatarKey: OLD_AVATAR, name: '홍길동' })

    await db.update(uploadedFile).set({ ownerId: USER_A }).where(eq(uploadedFile.key, NEW_AVATAR))
    ;[OLD_AVATAR, NEW_AVATAR].forEach((key) => fake.objects.set(key, { body: new ArrayBuffer(1), contentType: 'image/png', cacheControl: null }))
    expect(await updateMyProfile(USER_A, { ...INPUT, avatarKey: NEW_AVATAR })).toMatchObject({
        status: 'UPDATED',
        profile: { avatarKey: NEW_AVATAR },
    })
    expect([...fake.objects.keys()]).toEqual([NEW_AVATAR])

    await updateMyProfile(USER_A, { ...INPUT, avatarKey: NEW_AVATAR })
    expect([...fake.objects.keys()]).toEqual([NEW_AVATAR])
})

test('팔로우는 두 번 해도 한 명이고 풀면 사라지며 자기 자신은 거절한다', async () => {
    await setProfileFollow(USER_B, 'player_a', true)
    expect(await setProfileFollow(USER_B, 'player_a', true)).toMatchObject({ status: 'UPDATED', profile: { followerCount: 1, isFollowing: true } })
    expect(await getProfile('player_b', null)).toMatchObject({ followingCount: 1 })
    expect(await setProfileFollow(USER_B, 'player_a', false)).toMatchObject({ profile: { followerCount: 0, isFollowing: false } })
    expect(await setProfileFollow(USER_A, 'player_a', true)).toEqual({ status: 'SELF' })
})

test('사용자 목록은 기록을 바꾼 공개 사용자를 최신순으로 주고 태그를 만료하면 다시 읽는다', async () => {
    await db.insert(userRecordRevision).values([
        { userId: USER_A, revision: 1, updatedAt: TIMESTAMP },
        { userId: USER_B, revision: 1, updatedAt: LATER },
    ])
    const readHandles = async (page: number) => (await getUserList(page)).users.map(({ handle }) => handle)
    expect([await readHandles(1), await readHandles(2)]).toEqual([['player_b', 'player_a'], []])

    await setProfile(USER_B, { isPublic: false })
    expect(await readHandles(1)).toEqual(['player_b', 'player_a'])
    nextCache.revalidateTag('users:recent', { expire: 0 })
    expect(await getUserList(1)).toMatchObject({ users: [{ handle: 'player_a' }], pagination: { total: 1 } })
})

test('sitemap 은 공개 프로필만 주고 프로필과 기록 가운데 늦은 시각을 쓴다', async () => {
    await setProfile(USER_B, { isPublic: false })
    await db.insert(userRecordRevision).values({ userId: USER_A, revision: 1, updatedAt: LATER })
    expect(await getSitemapProfiles()).toEqual([{ handle: 'player_a', updatedAt: LATER }])
})

test('DB 가 실패하면 원래 오류를 숨기고 기록에 값을 남기지 않는다', async () => {
    await db.run(sql`alter table user_profile rename to user_profile_hidden`)
    try {
        await expect(getProfile('player_a', null)).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
    } finally {
        await db.run(sql`alter table user_profile_hidden rename to user_profile`)
    }
    expect(consoleError).toHaveBeenCalledTimes(1)
    expect(Bun.inspect(consoleError.mock.calls)).not.toContain('player_a')
})
