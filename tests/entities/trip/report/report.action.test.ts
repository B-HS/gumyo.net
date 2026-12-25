import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql-proxy'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

type Session = { user: { id: string; role: string } }

const ADMIN = { user: { id: 'admin-1', role: 'admin' } }
const USER = { user: { id: 'user-1', role: 'user' } }
const SIGNED_UP_USER_ID = 'k3JhT9vQxW2mZpL7sRbN4cYfA8dGuE1o'
const REPORT_ID = '00000000-0000-4000-8050-000000000001'
const POST_ID = '00000000-0000-4000-8020-000000000001'
const AT = '2026-12-25 00:00:00.000'

const events: string[] = []
const queries: { sql: string; params: unknown[] }[] = []
const results: unknown[][] = []
const db = drizzle(async (sql, params) => {
    queries.push({ sql, params })
    if (sql.startsWith('update `trip_report`')) events.push(`report ${String(params[0])}`)
    return { rows: sql.startsWith('select') ? (results.shift() ?? []) : [{ affectedRows: 1 }] }
})
const getDb = () => Object.assign(db, { transaction: <Result>(run: (tx: typeof db) => Promise<Result>) => run(db) })

const getSession = mock(async (): Promise<Session | null> => null)
const banUser = mock(async ({ body }: { body: { userId: string; banReason?: string } }) => events.push(`ban ${body.userId} ${body.banReason}`))
const unbanUser = mock(async ({ body }: { body: { userId: string } }) => events.push(`unban ${body.userId}`))
const revalidatePath = mock()
void mock.module('next/cache', () => ({ revalidatePath }))
void mock.module('next/headers', () => ({ headers: async () => new Headers({ cookie: 'trip.session_token=a' }) }))
void mock.module('next-intl/server', () => ({ getLocale: async () => 'ko' }))
void mock.module('@shared/i18n/navigation', () => ({ redirect: mock() }))
void mock.module('@entities/trip/auth/auth.server', () => ({ getAuth: () => ({ api: { getSession, banUser, unbanUser } }) }))
void mock.module('@shared/trip/server/db/client', () => ({ getDb }))

const actions = await import('@entities/trip/report/report.action')
const { GET } = await import('@app/sites/trip/api/admin/reports/route')

const createReportRow = (kind: string, targetId: string, status = 'open', handledAt: string | null = null) => [
    ...[REPORT_ID, 'reporter-1', kind, targetId, 'spam', null],
    ...[status, null, handledAt, AT],
]
const requestReports = (search = '') => GET(new Request(`https://trip.test/api/admin/reports${search}`), {})

beforeEach(() => {
    events.length = 0
    queries.length = 0
    results.length = 0
    revalidatePath.mockClear()
    getSession.mockResolvedValue(ADMIN)
})

describe('권한', () => {
    test.each([
        ['숨김', () => actions.hideReportTargetAction(REPORT_ID)],
        ['기각', () => actions.dismissReportAction(REPORT_ID)],
        ['신고로 이용 정지', () => actions.banReportedUserAction(REPORT_ID)],
        ['되돌리기', () => actions.reopenReportAction(REPORT_ID)],
        ['글 복구', () => actions.restorePostAction(POST_ID)],
        ['이용 정지', () => actions.banUserAction(SIGNED_UP_USER_ID)],
        ['정지 해제', () => actions.unbanUserAction(SIGNED_UP_USER_ID)],
    ])('관리자가 아니면 %s 을 거절하고 아무것도 읽거나 바꾸지 않는다', async (_name, run) => {
        getSession.mockResolvedValue(USER)

        expect(await run()).toMatchObject({ success: false, error: { code: 'FORBIDDEN', status: 403 } })
        expect([queries, events]).toEqual([[], []])
    })

    test.each([
        ['로그인하지 않으면', null, 401, 'error.unauthorized'],
        ['관리자가 아니면', USER, 403, 'error.forbidden'],
    ])('%s 목록 주소가 거절한다', async (_name, session, status, message) => {
        getSession.mockResolvedValue(session)
        const response = await requestReports()

        expect([response.status, await response.json()]).toMatchObject([status, { success: false, error: { message } }])
        expect(queries).toEqual([])
    })
})

test('마지막 쪽을 다 처리한 뒤 그 쪽을 부르면 앞 쪽을 준다', async () => {
    results.push([[20]])
    const response = await requestReports('?page=2')

    expect(await response.json()).toEqual({ success: true, data: { data: [], pagination: { page: 1, limit: 20, total: 20, totalPages: 1 } } })
})

test('가입한 사용자의 id 는 UUID 가 아니어도 신고할 수 있다', async () => {
    getSession.mockResolvedValue(USER)

    expect(await actions.submitReportAction({ kind: 'user', targetId: SIGNED_UP_USER_ID, reason: 'spam' })).toMatchObject({ success: true })
    expect(queries[0]?.params).toEqual(expect.arrayContaining([USER.user.id, SIGNED_UP_USER_ID]))
    expect(await actions.submitReportAction({ kind: 'user', targetId: '', reason: 'spam' })).toMatchObject({
        error: { message: 'validation.reportTargetNotFound' },
    })
})

test('숨긴 글의 화면을 다시 만든다', async () => {
    results.push([createReportRow('post', POST_ID)])

    expect(await actions.hideReportTargetAction(REPORT_ID)).toEqual({ success: true, data: { id: REPORT_ID, status: 'hidden' } })
    expect(revalidatePath).toHaveBeenCalledTimes(2)
})

test('글을 복구하고 화면을 다시 만든다. 신고는 건드리지 않는다', async () => {
    expect(await actions.restorePostAction(POST_ID)).toEqual({ success: true, data: { id: POST_ID } })
    expect(queries).toHaveLength(1)
    expect(queries[0]?.sql).toStartWith('update `trip_post`')
    expect(queries[0]?.params).toEqual([null, POST_ID])
    expect(revalidatePath).toHaveBeenCalledTimes(2)
})

test('글 id 가 UUID 가 아니면 복구하지 않는다', async () => {
    expect(await actions.restorePostAction('post-1')).toMatchObject({ success: false })
    expect(queries).toEqual([])
})

describe('이용 정지', () => {
    test('정지한 뒤에 신고를 닫는다', async () => {
        results.push([createReportRow('user', SIGNED_UP_USER_ID)])

        expect(await actions.banReportedUserAction(REPORT_ID)).toMatchObject({ success: true, data: { status: 'banned' } })
        expect(events).toEqual([`ban ${SIGNED_UP_USER_ID} spam`, 'report banned'])
    })

    test('정지하지 못하면 신고를 닫지 않는다', async () => {
        results.push([createReportRow('user', ADMIN.user.id)])
        banUser.mockRejectedValueOnce(new Error('YOU_CANNOT_BAN_YOURSELF'))

        expect(await actions.banReportedUserAction(REPORT_ID)).toMatchObject({ success: false })
        expect(events).toEqual([])
    })

    test('되돌리면 정지를 먼저 풀고 신고를 다시 연다', async () => {
        const row = createReportRow('user', SIGNED_UP_USER_ID, 'banned', AT)
        results.push([row], [row])

        expect(await actions.reopenReportAction(REPORT_ID)).toEqual({ success: true, data: { id: REPORT_ID, status: 'open' } })
        expect(events).toEqual([`unban ${SIGNED_UP_USER_ID}`, 'report open'])
    })

    test('기각한 신고를 되돌릴 때는 정지를 건드리지 않는다', async () => {
        const row = createReportRow('user', SIGNED_UP_USER_ID, 'dismissed', AT)
        results.push([row], [row])

        await actions.reopenReportAction(REPORT_ID)

        expect(events).toEqual(['report open'])
    })
})
