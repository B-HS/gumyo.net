import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql-proxy'

type Query = { sql: string; params: unknown[] }

const queries: Query[] = []
const results: unknown[][] = []
const writeResult = { affectedRows: 1 }

const POST_ID = 'post-1'
const COMMENT_ID = 'comment-1'
const AUTHOR_ID = 'author-1'
const VIEWER_ID = 'viewer-1'
const BOARD_ID = 'board-1'
const DELETED_AT = '2026-12-25 00:00:00.000'
const POST_NOT_FOUND = { code: 'NOT_FOUND', message: 'error.postNotFound' }
const COMMENT_NOT_FOUND = { code: 'NOT_FOUND', message: 'error.commentNotFound' }
const VISIBLE = [[POST_ID]]

const db = drizzle(async (sql, params) => {
    queries.push({ sql, params })
    return { rows: sql.startsWith('select') ? (results.shift() ?? []) : [writeResult] }
})
const getDb = () => Object.assign(db, { transaction: <Result>(run: (tx: typeof db) => Promise<Result>) => run(db) })

void mock.module('@shared/trip/server/db/client', () => ({ getDb }))

const { acceptComment, createComment, deleteComment, findComments } = await import('@entities/trip/community/comment.repository')
const { findPostLikeState, setPostLike } = await import('@entities/trip/community/post-like.repository')

const createPostRow = (acceptedCommentId: string | null, deletedAt: string | null = null) => [AUTHOR_ID, BOARD_ID, acceptedCommentId, deletedAt]
const findQueries = (start: string) => queries.filter(({ sql }) => sql.startsWith(start))

beforeEach(() => {
    queries.length = 0
    results.length = 0
    writeResult.affectedRows = 1
})

describe('볼 수 없는 글', () => {
    test.each([
        ['댓글 목록', () => findComments(POST_ID, VIEWER_ID)],
        ['댓글 쓰기', () => createComment(POST_ID, VIEWER_ID, { parentId: null, body: '댓글' })],
        ['좋아요 조회', () => findPostLikeState(POST_ID, VIEWER_ID)],
        ['좋아요', () => setPostLike(POST_ID, VIEWER_ID, true)],
    ])('%s: 없는 글로 답하고 더 읽거나 쓰지 않는다', async (_name, run) => {
        await expect(run()).rejects.toMatchObject(POST_NOT_FOUND)

        expect(queries).toHaveLength(1)
        expect(queries[0]?.sql).toContain('`trip_post`.`deleted_at` is null')
        expect(queries[0]?.sql).toContain('`trip_user_block`.`blocker_id` = ?')
    })

    test('확인한 뒤에 지워진 글에는 댓글을 저장하지 않는다', async () => {
        results.push(VISIBLE, [createPostRow(null, DELETED_AT)])

        await expect(createComment(POST_ID, VIEWER_ID, { parentId: null, body: '댓글' })).rejects.toMatchObject(POST_NOT_FOUND)
        expect(findQueries('insert')).toHaveLength(0)
    })
})

describe('답글', () => {
    test('맨 위 댓글에만 달 수 있고 나머지는 거절한다', async () => {
        results.push(VISIBLE, [createPostRow(null)])

        await expect(createComment(POST_ID, VIEWER_ID, { parentId: COMMENT_ID, body: '답글' })).rejects.toMatchObject({
            code: 'NOT_FOUND',
            message: 'error.parentCommentNotFound',
        })
        expect(queries[2]?.sql).toContain('`trip_comment`.`parent_id` is null')
        expect(findQueries('insert')).toHaveLength(0)
    })
})

describe('댓글 삭제', () => {
    test('채택된 댓글을 지우면 채택과 포인트를 거두고 댓글을 다시 센다', async () => {
        results.push([[POST_ID, VIEWER_ID]], [createPostRow(COMMENT_ID)], [[4]])

        expect(await deleteComment(COMMENT_ID)).toEqual({ id: COMMENT_ID, postId: POST_ID })
        expect(findQueries('insert into `trip_point_ledger`')[0]?.params).toEqual(expect.arrayContaining([VIEWER_ID, -10, 'revoked', COMMENT_ID]))
        expect(findQueries('update `trip_post`').map(({ params }) => params)).toEqual([
            [null, POST_ID],
            [4, POST_ID],
        ])
    })

    test('채택되지 않은 댓글을 지우면 포인트를 건드리지 않는다', async () => {
        results.push([[POST_ID, VIEWER_ID]], [createPostRow('comment-2')], [[0]])

        await deleteComment(COMMENT_ID)

        expect(findQueries('insert')).toHaveLength(0)
        expect(findQueries('update `trip_post`').map(({ params }) => params)).toEqual([[0, POST_ID]])
    })

    test('없거나 이미 지운 댓글은 없는 댓글로 답한다', async () => {
        await expect(deleteComment(COMMENT_ID)).rejects.toMatchObject(COMMENT_NOT_FOUND)

        writeResult.affectedRows = 0
        results.push([[POST_ID, VIEWER_ID]], [createPostRow(null)])
        await expect(deleteComment(COMMENT_ID)).rejects.toMatchObject(COMMENT_NOT_FOUND)
    })
})

describe('채택', () => {
    test('다시 채택하면 거둔 기록을 지우고 앞 댓글의 포인트를 거둔다', async () => {
        results.push([createPostRow('comment-2')], [[VIEWER_ID, 0]], [[POST_ID, 'author-2']])

        expect(await acceptComment(POST_ID, COMMENT_ID)).toEqual({ id: COMMENT_ID })
        expect(findQueries('delete from `trip_point_ledger`')[0]?.params).toEqual([VIEWER_ID, 'revoked', COMMENT_ID])
        expect(findQueries('insert').map(({ params }) => params.slice(1, 5))).toEqual([
            ['author-2', -10, 'revoked', 'comment-2'],
            [VIEWER_ID, 10, 'accepted', COMMENT_ID],
        ])
    })
})
