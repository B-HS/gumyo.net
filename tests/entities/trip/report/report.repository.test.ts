import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { DrizzleQueryError } from 'drizzle-orm/errors'
import { drizzle } from 'drizzle-orm/mysql-proxy'

type Query = { sql: string; params: unknown[] }

const queries: Query[] = []
const results: unknown[][] = []
const writeResult = { affectedRows: 1 }

const REPORT_ID = 'report-1'
const REPORTER_ID = 'reporter-1'
const ADMIN_ID = 'admin-1'
const POST_ID = 'post-1'
const COMMENT_ID = 'comment-1'
const AT = '2026-12-25 00:00:00.000'
const REPORT_VALUES = { kind: 'comment', targetId: COMMENT_ID, reason: 'spam', memo: null } as const

const beforeQuery = mock(() => {})
const db = drizzle(async (sql, params) => {
    beforeQuery()
    queries.push({ sql, params })
    return { rows: sql.startsWith('select') ? (results.shift() ?? []) : [writeResult] }
})
const getDb = () => Object.assign(db, { transaction: <Result>(run: (tx: typeof db) => Promise<Result>) => run(db) })

void mock.module('@shared/trip/server/db/client', () => ({ getDb }))

const { findOpenReportPage, hideReportTarget, reopenReport, submitReport } = await import('@entities/trip/report/report.repository')

const createReportRow = (kind: string, targetId: string, status = 'open', handledAt: string | null = null) => [
    ...[REPORT_ID, REPORTER_ID, kind, targetId, 'spam', null],
    ...[status, null, handledAt, AT],
]
const createCommentRef = () => [POST_ID, 'author-1']
const createPostRow = (acceptedCommentId: string | null) => ['author-1', 'board-1', acceptedCommentId, null]
const throwQueryError = (code: string) => () => {
    throw new DrizzleQueryError('insert', [], Object.assign(new Error(code), { code }))
}
const findParams = (start: string) => queries.filter(({ sql }) => sql.startsWith(start)).map(({ params }) => params)

beforeEach(() => {
    queries.length = 0
    results.length = 0
    writeResult.affectedRows = 1
    beforeQuery.mockReset()
})

describe('신고 접수', () => {
    test('동시에 보낸 같은 신고는 이미 신고한 대상이라고 답한다', async () => {
        beforeQuery.mockImplementationOnce(throwQueryError('ER_DUP_ENTRY'))

        await expect(submitReport(REPORTER_ID, REPORT_VALUES)).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: 'error.reportDuplicate' })
    })

    test('다른 DB 오류는 그대로 던진다', async () => {
        beforeQuery.mockImplementationOnce(throwQueryError('ER_LOCK_DEADLOCK'))

        await expect(submitReport(REPORTER_ID, REPORT_VALUES)).rejects.not.toHaveProperty('message', 'error.reportDuplicate')
    })
})

describe('신고 목록', () => {
    const REPORTER = [REPORTER_ID, '신고자', 'reporter', null]
    const NO_COMMENT = [null, null]
    const NO_POST = [null, null, null, null]
    const NO_USER = [null, null]
    const OPEN_POST = [POST_ID, '제목', null, 'free']
    const DELETED_POST = [POST_ID, '제목', AT, 'free']

    test.each([
        ['보이는 글', 'post', [...NO_COMMENT, ...OPEN_POST, ...NO_USER], 'visible', '제목', '/boards/free/post-1'],
        ['지운 글', 'post', [...NO_COMMENT, ...DELETED_POST, ...NO_USER], 'deleted', null, null],
        ['없는 글', 'post', [...NO_COMMENT, ...NO_POST, ...NO_USER], 'missing', null, null],
        ['보이는 댓글', 'comment', ['댓글', null, ...OPEN_POST, ...NO_USER], 'visible', '댓글', '/boards/free/post-1'],
        ['지운 글의 댓글', 'comment', ['댓글', null, ...DELETED_POST, ...NO_USER], 'visible', '댓글', null],
        ['지운 댓글', 'comment', ['댓글', AT, ...OPEN_POST, ...NO_USER], 'deleted', null, null],
        ['사용자', 'user', [...NO_COMMENT, ...NO_POST, '현석', 'hyunseok'], 'visible', 'hyunseok', '/u/hyunseok'],
        ['탈퇴한 사용자', 'user', [...NO_COMMENT, ...NO_POST, ...NO_USER], 'withdrawn', null, null],
    ])('%s: 문구 대신 상태를 돌려준다', async (_name, kind, targetRow, targetState, targetLabel, targetHref) => {
        results.push([[1]], [[...createReportRow(kind, 'target-1'), ...REPORTER, ...targetRow]])

        expect((await findOpenReportPage(1)).data[0]).toMatchObject({ id: REPORT_ID, targetState, targetLabel, targetHref })
    })

    test('범위를 넘은 쪽은 마지막 쪽으로 당긴다', async () => {
        results.push([[21]])

        expect((await findOpenReportPage(9)).pagination).toEqual({ page: 2, limit: 20, total: 21, totalPages: 2 })
        expect(queries[1]?.params.slice(-2)).toEqual([20, 20])
    })
})

describe('대상 숨김', () => {
    test('댓글을 숨기면 채택, 포인트, 댓글 수를 함께 정리하고 신고와 같은 시각을 적는다', async () => {
        results.push([createReportRow('comment', COMMENT_ID)], [createCommentRef()], [createPostRow(COMMENT_ID)], [[2]])

        expect(await hideReportTarget(REPORT_ID, ADMIN_ID)).toEqual({ id: REPORT_ID, status: 'hidden', postId: POST_ID })

        const [, deletedAt] = findParams('update `trip_comment`')[0] ?? []
        expect(findParams('update `trip_report`')).toEqual([['hidden', ADMIN_ID, deletedAt, REPORT_ID]])
        expect(findParams('insert into `trip_point_ledger`')[0]).toEqual(expect.arrayContaining([-10, 'revoked', COMMENT_ID]))
        expect(findParams('update `trip_post`')).toEqual([
            [null, POST_ID],
            [2, POST_ID],
        ])
    })

    test.each([
        ['지운 글', 'post', POST_ID, POST_ID],
        ['없는 댓글', 'comment', COMMENT_ID, null],
    ])('%s: 오류 없이 신고만 닫는다', async (_name, kind, targetId, postId) => {
        writeResult.affectedRows = 0
        results.push([createReportRow(kind, targetId)])

        expect(await hideReportTarget(REPORT_ID, ADMIN_ID)).toEqual({ id: REPORT_ID, status: 'hidden', postId })
        expect(findParams('update `trip_report`')).toHaveLength(1)
    })

    test('두 번 눌러도 처음 숨긴 시각을 지킨다', async () => {
        results.push([createReportRow('post', POST_ID, 'hidden', AT)])

        await hideReportTarget(REPORT_ID, ADMIN_ID)

        expect(findParams('update `trip_report`')).toEqual([['hidden', ADMIN_ID, AT, REPORT_ID]])
    })

    test('사용자 신고는 숨길 수 없다', async () => {
        results.push([createReportRow('user', 'user-1')])

        await expect(hideReportTarget(REPORT_ID, ADMIN_ID)).rejects.toMatchObject({ message: 'error.cannotHideUserReport' })
        expect(queries).toHaveLength(1)
    })
})

describe('신고 되돌리기', () => {
    test('이 신고가 숨긴 시각과 같은 댓글만 되살리고 댓글을 다시 센다', async () => {
        results.push([createReportRow('comment', COMMENT_ID, 'hidden', AT)], [createCommentRef()], [createPostRow(null)], [[3]])

        expect(await reopenReport(REPORT_ID)).toEqual({ id: REPORT_ID, status: 'open', postId: POST_ID })
        expect(findParams('update `trip_comment`')).toEqual([[null, COMMENT_ID, AT]])
        expect(findParams('update `trip_post`')).toEqual([[3, POST_ID]])
        expect(findParams('update `trip_report`')).toEqual([['open', null, null, REPORT_ID]])
    })

    test('글도 이 신고가 숨긴 시각과 같을 때만 되살린다', async () => {
        results.push([createReportRow('post', POST_ID, 'hidden', AT)])

        await reopenReport(REPORT_ID)

        expect(findParams('update `trip_post`')).toEqual([[null, POST_ID, AT]])
    })

    test('기각한 신고는 대상을 건드리지 않고 다시 연다', async () => {
        results.push([createReportRow('post', POST_ID, 'dismissed', AT)])

        expect(await reopenReport(REPORT_ID)).toEqual({ id: REPORT_ID, status: 'open', postId: null })
        expect(findParams('update `trip_post`')).toEqual([])
    })
})
