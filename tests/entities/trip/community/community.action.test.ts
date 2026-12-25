import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql-proxy'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

type Session = { user: { id: string; role: string } }

const AUTHOR = { user: { id: 'author-1', role: 'user' } }
const STRANGER = { user: { id: 'stranger-1', role: 'user' } }
const ADMIN = { user: { id: 'admin-1', role: 'admin' } }
const SIGNED_UP_USER_ID = 'k3JhT9vQxW2mZpL7sRbN4cYfA8dGuE1o'
const POST_ID = '00000000-0000-4000-8020-000000000001'
const COMMENT_ID = '00000000-0000-4000-8022-000000000001'
const TRIP_ID = '00000000-0000-4000-8010-000000000001'
const AT = '2026-12-25 00:00:00.000'
const BOARD_PAGES = [
    ['/sites/trip/[locale]/(shell)/boards/[key]', 'page'],
    ['/sites/trip/[locale]/(shell)/boards/[key]/[postId]', 'page'],
]
const BODY = { type: 'doc' as const, content: [{ type: 'paragraph' as const, content: [{ type: 'text' as const, text: '본문' }] }] }
const POST_INPUT = { title: '제목', body: BODY, tripId: null }

const queries: { sql: string; params: unknown[] }[] = []
const results: unknown[][] = []
const db = drizzle(async (sql, params) => {
    queries.push({ sql, params })
    return { rows: sql.startsWith('select') ? (results.shift() ?? []) : [{ affectedRows: 1 }] }
})
const getDb = () => Object.assign(db, { transaction: <Result>(run: (tx: typeof db) => Promise<Result>) => run(db) })

const getSession = mock(async (): Promise<Session | null> => null)
const revalidatePath = mock()
const redirect = mock(() => {
    throw Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;push;/login;307;' })
})
void mock.module('next/cache', () => ({ revalidatePath }))
void mock.module('next/headers', () => ({ headers: async () => new Headers({ cookie: 'trip.session_token=a' }) }))
void mock.module('next-intl/server', () => ({ getLocale: async () => 'ko' }))
void mock.module('@shared/i18n/navigation', () => ({ redirect }))
void mock.module('@entities/trip/auth/auth.server', () => ({ getAuth: () => ({ api: { getSession } }) }))
void mock.module('@shared/trip/server/db/client', () => ({ getDb }))

const actions = await import('@entities/trip/community/community.action')
const comments = await import('@app/sites/trip/api/posts/[postId]/comments/route')
const like = await import('@app/sites/trip/api/posts/[postId]/like/route')

const createPostRow = () => [
    ...[POST_ID, 'board-1', AUTHOR.user.id, '제목', JSON.stringify(BODY), '본문', null, 0, 0, 0, null, null, AT, AT],
    ...['free', 'free'],
]
const createCommentRow = () => [COMMENT_ID, POST_ID, AUTHOR.user.id, null, '댓글', 0, null, AT, AT]
const findWrites = () => queries.filter(({ sql }) => !sql.startsWith('select'))

beforeEach(() => {
    queries.length = 0
    results.length = 0
    revalidatePath.mockClear()
    getSession.mockResolvedValue(AUTHOR)
})

describe('볼 수 없는 글', () => {
    test.each([
        ['댓글', comments.GET],
        ['좋아요', like.GET],
    ])('%s 주소는 404 로 답한다', async (_name, get) => {
        const response = await get(new Request('https://trip.test'), { params: Promise.resolve({ postId: POST_ID }) })

        expect([response.status, await response.json()]).toMatchObject([404, { error: { code: 'NOT_FOUND', message: 'error.postNotFound' } }])
        expect(queries).toHaveLength(1)
    })

    test('좋아요와 댓글을 남길 수 없다', async () => {
        const failed = [await actions.togglePostLikeAction(POST_ID, true), await actions.createCommentAction(POST_ID, { body: '댓글' })]

        expect(failed).toMatchObject([{ error: { message: 'error.postNotFound' } }, { error: { message: 'error.postNotFound' } }])
        expect(findWrites()).toEqual([])
    })
})

describe('권한', () => {
    test.each([
        ['글쓰기', () => actions.createPostAction({ ...POST_INPUT, boardKey: 'free' })],
        ['글 수정', () => actions.updatePostAction(POST_ID, POST_INPUT)],
        ['글 삭제', () => actions.deletePostAction(POST_ID)],
        ['좋아요', () => actions.togglePostLikeAction(POST_ID, true)],
        ['댓글 쓰기', () => actions.createCommentAction(POST_ID, { body: '댓글' })],
        ['댓글 삭제', () => actions.deleteCommentAction(COMMENT_ID)],
        ['채택', () => actions.acceptCommentAction(POST_ID, COMMENT_ID)],
        ['차단', () => actions.blockUserAction(SIGNED_UP_USER_ID)],
        ['차단 해제', () => actions.unblockUserAction(SIGNED_UP_USER_ID)],
    ])('로그인하지 않으면 %s 대신 로그인 화면으로 간다', async (_name, run) => {
        getSession.mockResolvedValue(null)

        await expect(run()).rejects.toThrow('NEXT_REDIRECT')
        expect(queries).toEqual([])
    })

    test('남의 글은 관리자도 고칠 수 없고, 지우는 것은 관리자만 할 수 있다', async () => {
        getSession.mockResolvedValue(ADMIN)
        results.push([createPostRow()])
        expect(await actions.updatePostAction(POST_ID, POST_INPUT)).toMatchObject({ success: false, error: { code: 'FORBIDDEN' } })

        getSession.mockResolvedValue(STRANGER)
        results.push([createPostRow()])
        expect(await actions.deletePostAction(POST_ID)).toMatchObject({ success: false, error: { code: 'FORBIDDEN' } })
        expect(findWrites()).toEqual([])

        getSession.mockResolvedValue(ADMIN)
        results.push([createPostRow()])
        expect(await actions.deletePostAction(POST_ID)).toEqual({ success: true, data: { id: POST_ID, boardKey: 'free' } })
        expect(findWrites()).toHaveLength(1)
    })

    test('남의 댓글은 지울 수 없다', async () => {
        getSession.mockResolvedValue(STRANGER)
        results.push([createCommentRow()])

        expect(await actions.deleteCommentAction(COMMENT_ID)).toMatchObject({ error: { code: 'FORBIDDEN' } })
        expect(findWrites()).toEqual([])
    })

    test('글쓴이가 아니면 채택할 수 없다', async () => {
        getSession.mockResolvedValue(STRANGER)
        results.push([[AUTHOR.user.id, 'qna', 'answerer-1', null, 0]])

        expect(await actions.acceptCommentAction(POST_ID, COMMENT_ID)).toMatchObject({ error: { code: 'FORBIDDEN' } })
        expect(findWrites()).toEqual([])
    })

    test('남의 비공개 여행은 글에 붙일 수 없다', async () => {
        results.push([['owner-1', 0]])

        expect(await actions.createPostAction({ ...POST_INPUT, boardKey: 'free', tripId: TRIP_ID })).toMatchObject({ error: { code: 'FORBIDDEN' } })
        expect(findWrites()).toEqual([])
    })
})

test('글을 고치면 게시판과 글 화면을 다시 만든다', async () => {
    results.push([createPostRow()])

    expect(await actions.updatePostAction(POST_ID, POST_INPUT)).toEqual({ success: true, data: { id: POST_ID, boardKey: 'free' } })
    expect(revalidatePath.mock.calls).toEqual(BOARD_PAGES)
})

test('가입한 사용자의 id 는 UUID 가 아니어도 차단할 수 있고, 자기 자신은 차단할 수 없다', async () => {
    expect(await actions.blockUserAction(SIGNED_UP_USER_ID)).toMatchObject({ success: true })
    expect(findWrites()[0]?.params).toEqual(expect.arrayContaining([AUTHOR.user.id, SIGNED_UP_USER_ID]))

    expect(await actions.blockUserAction(AUTHOR.user.id)).toMatchObject({ error: { message: 'error.cannotBlockSelf' } })
    expect(findWrites()).toHaveLength(1)
})
