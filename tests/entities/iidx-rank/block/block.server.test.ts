import { afterAll, beforeAll, expect, test } from 'bun:test'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })

const { blockUser, getBlockList, unblockUser } = await import('@entities/iidx-rank/block/block.server')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { userProfile } = await import('@shared/iidx-rank/server/db/profile-schema')

const CREATED_AT = new Date('2026-12-25T00:00:00Z')
const TIMESTAMP = CREATED_AT.toISOString()
const AVATAR_KEY = 'avatar/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png'
const TARGET = { handle: 'target', name: 'target', avatarUrl: `/api/files/${AVATAR_KEY}` }

beforeAll(async () => {
    const ids = ['viewer', 'target', 'other']
    await db.insert(user).values(ids.map((id) => ({ id, name: id, email: `${id}@example.com`, createdAt: CREATED_AT, updatedAt: CREATED_AT })))
    await db.insert(userProfile).values(
        ids.map((id) => ({
            userId: id,
            handle: id,
            avatarKey: id === 'target' ? AVATAR_KEY : null,
            createdAt: TIMESTAMP,
            updatedAt: TIMESTAMP,
        })),
    )
})
afterAll(close)

test('차단은 두 번 해도 한 줄이고 본인의 목록에만 있으며 풀면 사라진다', async () => {
    await blockUser('viewer', 'target')
    expect(await blockUser('viewer', 'target')).toEqual({ ok: true, list: { users: [TARGET] } })
    expect(await getBlockList('other')).toEqual({ users: [] })

    await unblockUser('other', 'target')
    expect(await getBlockList('viewer')).toEqual({ users: [TARGET] })
    expect(await unblockUser('viewer', 'target')).toEqual({ ok: true, list: { users: [] } })
})

test('없는 사람과 자기 자신은 거절한다', async () => {
    expect(await blockUser('viewer', 'missing')).toEqual({ ok: false, reason: 'USER_NOT_FOUND' })
    expect(await blockUser('viewer', 'viewer')).toEqual({ ok: false, reason: 'SELF_TARGET' })
    expect(await getBlockList('viewer')).toEqual({ users: [] })
})
