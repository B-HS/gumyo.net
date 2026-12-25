import { afterAll, beforeEach, expect, spyOn, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { auditUser, deleteUser } = await import('@scripts/iidx-rank/reset-user')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { boardComment, boardPost } = await import('@shared/iidx-rank/server/db/board-schema')
const { uploadedFile } = await import('@shared/iidx-rank/server/db/file-schema')
const { userProfile } = await import('@shared/iidx-rank/server/db/profile-schema')
const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')

const SCRIPT_PATH = Bun.resolveSync('@scripts/iidx-rank/reset-user', import.meta.dir)
const CREATED_AT = new Date('2026-12-25T00:00:00Z')
const TIMESTAMP = CREATED_AT.toISOString()
const TARGET = { id: 'target', email: 'target@example.com' }
const AVATAR_KEY = 'avatar/00000000-0000-4000-8000-000000000001.png'
const OWN_POST_KEY = 'board/00000000-0000-4000-8000-000000000002.png'
const SHARED_KEY = 'board/00000000-0000-4000-8000-000000000003.png'
const OTHER_KEY = 'board/00000000-0000-4000-8000-000000000004.png'
const ALL_KEYS = [AVATAR_KEY, OWN_POST_KEY, SHARED_KEY, OTHER_KEY]
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const { db, url, close } = await createTestDb()

const createContent = (key: string) => JSON.stringify({ type: 'doc', content: [{ type: 'image', attrs: { src: `/api/files/${key}` } }] })
const createPost = (id: string, authorId: string, key: string, commentCount: number) => ({
    id,
    authorId,
    kind: 'general' as const,
    title: id,
    content: createContent(key),
    commentCount,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
})
const createComment = (id: string, postId: string, authorId: string) => ({ id, postId, authorId, content: id, createdAt: TIMESTAMP })
const createStorage = () => {
    const keys = new Set(ALL_KEYS)
    return {
        keys,
        delete: async (key: string) => {
            keys.delete(key)
        },
    }
}
const countRows = async () => [await db.$count(user), await db.$count(boardPost), await db.$count(boardComment), await db.$count(uploadedFile)]

beforeEach(async () => {
    await db.delete(user)
    await db
        .insert(user)
        .values(['target', 'other'].map((id) => ({ id, name: id, email: `${id}@example.com`, createdAt: CREATED_AT, updatedAt: CREATED_AT })))
    await db.insert(userProfile).values({ userId: 'target', handle: 'target', avatarKey: AVATAR_KEY, createdAt: TIMESTAMP, updatedAt: TIMESTAMP })
    await db.insert(boardPost).values([createPost('own-post', 'target', OWN_POST_KEY, 1), createPost('other-post', 'other', SHARED_KEY, 3)])
    await db
        .insert(boardComment)
        .values([
            createComment('comment-1', 'own-post', 'other'),
            createComment('comment-2', 'other-post', 'target'),
            createComment('comment-3', 'other-post', 'other'),
            createComment('comment-4', 'other-post', 'other'),
        ])
    await db.insert(uploadedFile).values(
        ALL_KEYS.map((key) => ({
            key,
            ownerId: key === OTHER_KEY ? 'other' : 'target',
            purpose: key === AVATAR_KEY ? ('avatar' as const) : ('board' as const),
            contentType: 'image/png',
            size: 1,
            createdAt: TIMESTAMP,
        })),
    )
})
afterAll(close)

test('audit 는 지울 수와 남길 수만 세고 아무것도 지우지 않는다', async () => {
    const before = await countRows()

    expect(await auditUser(db, TARGET)).toEqual({ records: 0, authAccounts: 0, sessions: 0, filesToDelete: 2, filesToKeep: 1 })
    expect(await countRows()).toEqual(before)
})

test('그 사람의 자료와 쓰이지 않는 파일만 지우고 다른 사람의 글과 그 그림은 남긴다', async () => {
    const storage = createStorage()

    expect(await deleteUser(db, storage, TARGET)).toEqual({ deletedFiles: 2, keptKeys: [SHARED_KEY], failedKeys: [] })
    expect([...storage.keys]).toEqual([SHARED_KEY, OTHER_KEY])
    expect(await countRows()).toEqual([1, 1, 2, 1])
    expect(await db.select({ content: boardPost.content, commentCount: boardPost.commentCount }).from(boardPost)).toEqual([
        { content: createContent(SHARED_KEY), commentCount: 2 },
    ])
})

test('저장소가 없거나 실패하면 지우지 못한 키를 모두 돌려준다', async () => {
    const storage = { delete: () => Promise.reject(new Error('storage is down')) }

    expect(await deleteUser(db, storage, TARGET)).toEqual({ deletedFiles: 0, keptKeys: [SHARED_KEY], failedKeys: [AVATAR_KEY, OWN_POST_KEY] })
    await db.insert(user).values({ ...TARGET, name: 'target', createdAt: CREATED_AT, updatedAt: CREATED_AT })
    await db
        .insert(uploadedFile)
        .values({ key: AVATAR_KEY, ownerId: 'target', purpose: 'avatar', contentType: 'image/png', size: 1, createdAt: TIMESTAMP })
    expect(await deleteUser(db, null, TARGET)).toEqual({ deletedFiles: 0, keptKeys: [], failedKeys: [AVATAR_KEY] })
})

test('DB 에서 지우지 못하면 저장소의 파일을 건드리지 않는다', async () => {
    const storage = createStorage()
    const transaction = spyOn(db, 'transaction').mockRejectedValueOnce(new Error('database is down'))

    await expect(deleteUser(db, storage, TARGET)).rejects.toThrow('database is down')
    expect(storage.keys.size).toBe(ALL_KEYS.length)
    transaction.mockRestore()
})

test('명령은 동작을 적지 않으면 audit 이고 저장소 설정 없이 지우면 키를 출력하고 1 로 끝난다', async () => {
    const run = (...args: string[]) =>
        Bun.spawnSync([process.execPath, '--no-env-file', '--conditions=react-server', SCRIPT_PATH, TARGET.email, ...args], {
            env: {
                IIDX_DATABASE_URL: url,
                IIDX_BETTER_AUTH_URL: 'http://iidx-rank.localhost:31099',
                IIDX_BETTER_AUTH_SECRET: 'test-secret-'.repeat(4),
            },
        })

    const audit = run()
    expect(audit.stderr.toString()).toBe('')
    expect([audit.exitCode, audit.stdout.toString()]).toEqual([0, expect.stringContaining('"filesToKeep":1')])
    expect(await db.$count(user, eq(user.id, 'target'))).toBe(1)

    const deletion = run('delete')
    expect([deletion.exitCode, deletion.stdout.toString()]).toEqual([1, expect.stringContaining(AVATAR_KEY)])
    expect(await db.$count(user, eq(user.id, 'target'))).toBe(0)
    expect(consoleError).not.toHaveBeenCalled()
})
