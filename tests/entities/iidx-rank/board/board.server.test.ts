import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })

const react = await import('react')
const cachedFunctions: unknown[] = []
mock.module('react', () => ({
    ...react,
    cache: <Args extends string[], Result>(load: (...args: Args) => Result) => {
        const results = new Map<string, Result>()
        const read = (...args: Args) => {
            const key = JSON.stringify(args)
            const result = results.get(key) ?? load(...args)
            results.set(key, result)
            return result
        }
        cachedFunctions.push(read)
        return read
    },
}))
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession: async () => null }))
mock.module('next/cache', () => ({ unstable_cache: (load: () => Promise<unknown>) => load }))

const { getBoardCommentList, getBoardPost, getBoardPostList, getMyBoardActivity, getSitemapPosts, publishBoardPost, reviseBoardPost } =
    await import('@entities/iidx-rank/board/board.server')
const { readPostRow } = await import('@entities/iidx-rank/board/board.storage')
const { getDb } = await import('@shared/iidx-rank/server/db/get-db')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { boardComment, boardPost } = await import('@shared/iidx-rank/server/db/board-schema')
const { userBlock, userProfile } = await import('@shared/iidx-rank/server/db/profile-schema')

const VIEWER = { id: 'viewer', role: 'user' }
const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const createId = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`
const createImageContent = (alt: string) => ({
    type: 'doc',
    content: [{ type: 'blockquote', content: [{ type: 'image', attrs: { src: `/api/files/board/${createId(1)}.png`, alt } }] }],
})
const createPostRow = (index: number, authorId: string, content: unknown = createImageContent('그림')) => ({
    id: createId(index),
    authorId,
    kind: 'general' as const,
    title: `글 ${index}`,
    content: JSON.stringify(content),
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
})
const createCommentRow = (index: number, authorId: string, createdAt: string) => ({
    id: createId(index),
    postId: createId(1),
    authorId,
    content: `댓글 ${index}`,
    createdAt,
})

await db
    .insert(user)
    .values(['viewer', 'blocked', 'other'].map((id) => ({ id, name: id, email: `${id}@example.com`, createdAt: new Date(), updatedAt: new Date() })))
await db
    .insert(userProfile)
    .values(['viewer', 'blocked', 'other'].map((id) => ({ userId: id, handle: id, createdAt: TIMESTAMP, updatedAt: TIMESTAMP })))
await db.insert(userBlock).values({ blockerId: 'viewer', blockedId: 'blocked', createdAt: TIMESTAMP })

beforeEach(async () => {
    await db.delete(boardPost)
})
afterAll(() => {
    getDb().$client.close()
    close()
})

test('차단한 사람의 글은 목록과 수에서 빠지고 주소로는 열린다', async () => {
    await db.insert(boardPost).values([createPostRow(11, 'blocked'), createPostRow(12, 'other')])

    const list = await getBoardPostList(VIEWER, 1)
    expect(list.posts.map(({ id }) => id)).toEqual([createId(12)])
    expect(list.pagination).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 })
    expect((await getBoardPostList(null, 1)).pagination.total).toBe(2)
    expect(await getBoardPost(VIEWER, createId(11))).toMatchObject({ id: createId(11), canEdit: false, canDelete: false })
})

test('댓글은 최신순이고 같은 시각이면 id 의 역순이며 차단한 사람의 댓글은 빠진다', async () => {
    await db.insert(boardPost).values(createPostRow(1, 'viewer'))
    await db
        .insert(boardComment)
        .values([
            createCommentRow(21, 'other', '2026-01-01T00:00:00.000Z'),
            createCommentRow(22, 'other', '2026-01-02T00:00:00.000Z'),
            createCommentRow(23, 'viewer', '2026-01-02T00:00:00.000Z'),
            createCommentRow(24, 'blocked', '2026-01-03T00:00:00.000Z'),
        ])

    expect((await getBoardCommentList(VIEWER, createId(1), 1))?.comments.map(({ content }) => content)).toEqual(['댓글 23', '댓글 22', '댓글 21'])
    expect((await getMyBoardActivity(VIEWER)).comments.map(({ excerpt }) => excerpt)).toEqual(['댓글 22', '댓글 21'])
    expect(await getBoardCommentList(VIEWER, createId(99), 1)).toBeNull()
})

test('그림 설명은 200자까지 저장하고 201자는 쓰기와 수정에서 거절한다', async () => {
    const accepted = await publishBoardPost(VIEWER, { kind: 'general', title: '제목', content: createImageContent('가'.repeat(200)) })
    if (!accepted.ok) throw new Error(accepted.reason)

    const content = createImageContent('가'.repeat(201))
    expect(await publishBoardPost(VIEWER, { kind: 'general', title: '제목', content })).toEqual({ ok: false, reason: 'INVALID_CONTENT' })
    expect(await reviseBoardPost(VIEWER, accepted.post.id, { title: '제목', content })).toEqual({ ok: false, reason: 'INVALID_CONTENT' })
})

test('이미 저장된 201자 그림 설명은 그대로 읽는다', async () => {
    const content = createImageContent('가'.repeat(201))
    await db.insert(boardPost).values(createPostRow(31, 'other', content))

    expect((await getBoardPost(null, createId(31)))?.content).toEqual(content)
})

test('한 요청에서 같은 글은 한 번만 읽는다', async () => {
    await db.insert(boardPost).values(createPostRow(41, 'other'))
    await getBoardPost(null, createId(41))
    await db.delete(boardPost)

    expect(cachedFunctions).toContain(readPostRow)
    expect(await getBoardPost(VIEWER, createId(41))).toMatchObject({ id: createId(41) })
})

test('sitemap 의 글은 고친 시각의 최신순이다', async () => {
    await db.insert(boardPost).values([createPostRow(51, 'other'), { ...createPostRow(52, 'other'), updatedAt: '2026-02-01T00:00:00.000Z' }])

    expect(await getSitemapPosts()).toEqual([
        { id: createId(52), updatedAt: '2026-02-01T00:00:00.000Z' },
        { id: createId(51), updatedAt: TIMESTAMP },
    ])
})
