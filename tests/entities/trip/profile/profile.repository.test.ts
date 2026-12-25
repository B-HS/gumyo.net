import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { DrizzleQueryError } from 'drizzle-orm/errors'
import { drizzle } from 'drizzle-orm/mysql-proxy'

type Query = { sql: string; params: unknown[] }

const USER_ID = 'user-1'
const OLD_IMAGE = 'https://files.test/old-avatar.png'
const OLD_BANNER = 'https://files.test/old-banner.png'
const NEW_IMAGE = 'https://files.test/new-avatar.png'
const AVATAR_ID = 'upload-avatar'
const PROFILE = { name: '현석', bio: null }
const SETTINGS_ROW = ['현석', 'hyunseok', NEW_IMAGE, OLD_BANNER, null]

const queries: Query[] = []
const results: unknown[][] = []
const events: string[] = []
const beforeQuery = mock(() => {})
const db = drizzle(async (sql, params) => {
    beforeQuery()
    queries.push({ sql, params })
    return { rows: sql.startsWith('select') ? (results.shift() ?? []) : [{ affectedRows: 1 }] }
})
const transaction = async <Result>(run: (tx: typeof db) => Promise<Result>) => {
    const result = await run(db)
    events.push('commit')
    return result
}

void mock.module('@shared/trip/server/db/client', () => ({ getDb: () => Object.assign(db, { transaction }) }))
void mock.module('@entities/trip/upload/upload-purge.repository', () => ({
    purgeTripUploadObjects: async (keys: string[]) => events.push(`purge ${keys.join()}`),
}))

const { changeUsername, findPublicProfilesForSitemap, updateProfile } = await import('@entities/trip/profile/profile.repository')

const findQueries = (start: string) => queries.filter(({ sql }) => sql.startsWith(start))

beforeEach(() => {
    queries.length = 0
    results.length = 0
    events.length = 0
    beforeQuery.mockReset()
})

describe('프로필 저장', () => {
    test('사진을 바꾸면 저장이 끝난 뒤 앞 그림만 지운다', async () => {
        results.push([[OLD_IMAGE, OLD_BANNER]], [[NEW_IMAGE]], [['uploads/avatar/old.png']], [SETTINGS_ROW])

        expect(await updateProfile(USER_ID, { ...PROFILE, avatarUploadId: AVATAR_ID })).toMatchObject({ image: NEW_IMAGE, bannerUrl: OLD_BANNER })
        expect(queries[1]?.params.slice(0, 3)).toEqual([AVATAR_ID, USER_ID, 'avatar'])
        expect(queries[1]?.sql).toEndWith('for update')
        expect(queries[3]?.params).toEqual([USER_ID, OLD_IMAGE])
        expect(events).toEqual(['commit', 'purge uploads/avatar/old.png'])
    })

    test('그림을 건드리지 않으면 그대로 두고 지우지 않는다', async () => {
        results.push([[OLD_IMAGE, OLD_BANNER]], [SETTINGS_ROW])

        await updateProfile(USER_ID, PROFILE)

        const [update] = findQueries('update `trip_user`')
        expect(update?.params).toEqual(expect.arrayContaining([OLD_IMAGE, OLD_BANNER]))
        expect(update?.sql).not.toContain('banner_upload_id')
        expect(events).toEqual(['commit', 'purge '])
    })

    test('사진과 대문을 없애면 두 그림을 모두 지운다', async () => {
        results.push([[OLD_IMAGE, OLD_BANNER]], [['a.png'], ['b.png']], [SETTINGS_ROW])

        await updateProfile(USER_ID, { ...PROFILE, avatarUploadId: null, bannerUploadId: null })

        expect(findQueries('update `trip_user`')[0]?.sql).toContain('`banner_upload_id` = ?')
        expect(queries[2]?.params).toEqual([USER_ID, OLD_IMAGE, OLD_BANNER])
        expect(events).toEqual(['commit', 'purge a.png,b.png'])
    })

    test('내 것이 아니거나 용도가 다른 업로드는 저장하지 않는다', async () => {
        results.push([[OLD_IMAGE, OLD_BANNER]], [])

        await expect(updateProfile(USER_ID, { ...PROFILE, bannerUploadId: AVATAR_ID })).rejects.toMatchObject({ message: 'error.uploadNotFound' })
        expect(queries[1]?.params.slice(0, 3)).toEqual([AVATAR_ID, USER_ID, 'banner'])
        expect(findQueries('update')).toEqual([])
        expect(events).toEqual([])
    })
})

test.each([
    ['ER_DUP_ENTRY', 'error.usernameTaken'],
    ['ER_LOCK_DEADLOCK', 'Failed query'],
])('사용자명을 바꿀 때 %s 이면 %s 로 답한다', async (code, message) => {
    beforeQuery.mockImplementationOnce(() => {
        throw new DrizzleQueryError('update', [], Object.assign(new Error(code), { code }))
    })

    await expect(changeUsername(USER_ID, 'taken')).rejects.toThrow(message)
})

test('사이트맵의 프로필은 최근에 고친 2,000개까지다', async () => {
    await findPublicProfilesForSitemap()

    expect(queries[0]?.sql).toEndWith('order by `trip_user`.`updated_at` desc limit ?')
    expect(queries[0]?.params).toEqual([false, 2000])
})
