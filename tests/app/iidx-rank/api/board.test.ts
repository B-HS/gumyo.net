import { afterAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })

type Session = { user: { id: string; role: string } }
type Body = { success: boolean; data: Record<string, unknown>; error: { code: string } }

const MEMBER: Session = { user: { id: 'member', role: 'user' } }
const OTHER: Session = { user: { id: 'other', role: 'user' } }
const ADMIN: Session = { user: { id: 'admin', role: 'admin' } }

const getSession = mock<() => Promise<Session | null>>(async () => null)
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))

const postsRoute = await import('@app/sites/iidx-rank/api/board/posts/route')
const postRoute = await import('@app/sites/iidx-rank/api/board/posts/[postId]/route')
const commentsRoute = await import('@app/sites/iidx-rank/api/board/posts/[postId]/comments/route')
const commentRoute = await import('@app/sites/iidx-rank/api/board/comments/[commentId]/route')
const mineRoute = await import('@app/sites/iidx-rank/api/board/mine/route')
const { getDb } = await import('@shared/iidx-rank/server/db/get-db')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { boardPost } = await import('@shared/iidx-rank/server/db/board-schema')

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const MISSING_ID = '00000000-0000-4000-8000-000000000000'
const CONTENT = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '본문' }] }] }
const GENERAL = { kind: 'general', title: '제목', content: CONTENT }
const NOTICE = { ...GENERAL, kind: 'notice' }
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const createRequest = (method: string, body?: unknown, headers: Record<string, string> = { Origin: ORIGIN }) =>
    new Request(`${ORIGIN}/api/board`, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        ...(body !== undefined && { body: JSON.stringify(body) }),
    })
const postContext = (postId: string) => ({ params: Promise.resolve({ postId }) })
const commentContext = (commentId: string) => ({ params: Promise.resolve({ commentId }) })
const read = async (response: Response) => {
    const body: Body = await response.json()
    return { status: response.status, data: body.data, code: body.error?.code }
}
const createPost = async (session: Session, body: unknown = GENERAL) => {
    getSession.mockResolvedValue(session)
    return read(await postsRoute.POST(createRequest('POST', body)))
}
const createPostId = async (session: Session, body?: unknown) => String((await createPost(session, body)).data.id)
const patchPost = async (id: string) => read(await postRoute.PATCH(createRequest('PATCH', { title: '고친 제목', content: CONTENT }), postContext(id)))
const deletePost = async (id: string) => read(await postRoute.DELETE(createRequest('DELETE'), postContext(id)))
const addComment = async (postId: string, content = '댓글') => read(await commentsRoute.POST(createRequest('POST', { content }), postContext(postId)))

await db.insert(user).values(
    [MEMBER, OTHER, ADMIN].map(({ user: { id, role } }) => ({
        id,
        role: role === 'admin' ? ('admin' as const) : ('user' as const),
        name: id,
        email: `${id}@example.com`,
        createdAt: new Date(),
        updatedAt: new Date(),
    })),
)

beforeEach(async () => {
    await db.delete(boardPost)
    getSession.mockResolvedValue(null)
    consoleError.mockClear()
})
afterAll(() => {
    getDb().$client.close()
    close()
})

test('쓰기는 다른 출처를 403, 비로그인을 401 로 거절하고 아무것도 바꾸지 않는다', async () => {
    const id = await createPostId(MEMBER)
    const writes = (request: (method: string) => Request) => [
        postsRoute.POST(request('POST')),
        postRoute.PATCH(request('PATCH'), postContext(id)),
        postRoute.DELETE(request('DELETE'), postContext(id)),
        commentsRoute.POST(request('POST'), postContext(id)),
        commentRoute.DELETE(request('DELETE'), commentContext(MISSING_ID)),
    ]
    const readCodes = async (responses: Promise<Response>[]) =>
        (await Promise.all(responses.map(async (item) => read(await item)))).map(({ code }) => code)

    expect(await readCodes(writes((method) => createRequest(method, undefined, { Origin: 'https://evil.example' })))).toEqual(
        Array(5).fill('ORIGIN_NOT_ALLOWED'),
    )
    getSession.mockResolvedValue(null)
    expect(await readCodes(writes((method) => createRequest(method)))).toEqual(Array(5).fill('AUTH_REQUIRED'))
    expect(await db.$count(boardPost)).toBe(1)
})

test('공지는 관리자만 쓰고 고치고 지운다', async () => {
    expect(await createPost(MEMBER, NOTICE)).toMatchObject({ status: 403, code: 'FORBIDDEN' })
    const id = await createPostId(ADMIN, NOTICE)

    getSession.mockResolvedValue(MEMBER)
    expect([(await patchPost(id)).status, (await deletePost(id)).status]).toEqual([403, 403])
    getSession.mockResolvedValue(ADMIN)
    expect([(await patchPost(id)).status, (await deletePost(id)).status]).toEqual([200, 200])
})

test('일반 글은 쓴 사람만 고치고, 쓴 사람과 관리자가 지운다', async () => {
    const id = await createPostId(MEMBER)

    getSession.mockResolvedValue(OTHER)
    expect([(await patchPost(id)).status, (await deletePost(id)).status]).toEqual([403, 403])
    getSession.mockResolvedValue(ADMIN)
    expect(await patchPost(id)).toMatchObject({ status: 403, code: 'FORBIDDEN' })
    expect((await read(await postRoute.GET(createRequest('GET'), postContext(id)))).data).toMatchObject({ canEdit: false, canDelete: true })
    getSession.mockResolvedValue(MEMBER)
    expect(await patchPost(id)).toMatchObject({ status: 200, data: { title: '고친 제목', canEdit: true, canDelete: true } })
    getSession.mockResolvedValue(ADMIN)
    expect(await deletePost(id)).toMatchObject({ status: 200, data: { id } })
    expect(await deletePost(id)).toMatchObject({ status: 404, code: 'POST_NOT_FOUND' })
})

test('댓글은 쓴 사람과 관리자만 지운다', async () => {
    const postId = await createPostId(ADMIN)
    getSession.mockResolvedValue(MEMBER)
    const ids = [(await addComment(postId)).data.id, (await addComment(postId)).data.id].map(String)
    const remove = async (id = '') => read(await commentRoute.DELETE(createRequest('DELETE'), commentContext(id)))

    getSession.mockResolvedValue(OTHER)
    expect(await remove(ids[0])).toMatchObject({ status: 403, code: 'FORBIDDEN' })
    getSession.mockResolvedValue(MEMBER)
    expect((await remove(ids[0])).status).toBe(200)
    getSession.mockResolvedValue(ADMIN)
    expect((await remove(ids[1])).status).toBe(200)
    expect(await remove(ids[1])).toMatchObject({ status: 404, code: 'COMMENT_NOT_FOUND' })
    expect((await read(await postRoute.GET(createRequest('GET'), postContext(postId)))).data.commentCount).toBe(0)
})

test('10분에 글 5개, 댓글 20개를 넘으면 429 이고 다른 사람은 쓸 수 있다', async () => {
    const ids = [
        await createPostId(MEMBER),
        await createPostId(MEMBER),
        await createPostId(MEMBER),
        await createPostId(MEMBER),
        await createPostId(MEMBER),
    ]
    expect(await createPost(MEMBER)).toMatchObject({ status: 429, code: 'RATE_LIMITED' })
    expect((await createPost(OTHER)).status).toBe(200)

    const statuses: number[] = []
    for (let index = 0; index < 21; index += 1) statuses.push((await addComment(ids[0] ?? '')).status)
    expect(statuses).toEqual([...Array(20).fill(200), 429])
})

test('잘못된 쪽 번호, id, 본문은 정한 코드로 거절한다', async () => {
    const id = await createPostId(MEMBER)
    const list = (query: string) => postsRoute.GET(new Request(`${ORIGIN}/api/board/posts${query}`))
    const comments = (query: string) => commentsRoute.GET(new Request(`${ORIGIN}/api/board/posts/x/comments${query}`), postContext(id))

    expect([(await list('')).status, (await list('?page=2')).status, (await list('?page=0')).status, (await list('?page=a')).status]).toEqual([
        200, 200, 400, 400,
    ])
    expect([(await comments('?page=2')).status, (await comments('?page=-1')).status]).toEqual([200, 400])
    expect(await deletePost('not-a-uuid')).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
    expect(await createPost(MEMBER, { ...GENERAL, title: ' ' })).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
    expect(await createPost(MEMBER, { ...GENERAL, content: { type: 'doc', content: [{ type: 'script' }] } })).toMatchObject({
        status: 400,
        code: 'INVALID_CONTENT',
    })
    expect(await addComment(MISSING_ID)).toMatchObject({ status: 404, code: 'POST_NOT_FOUND' })
    expect(await createPost(MEMBER, { ...GENERAL, title: 'a'.repeat(210_000) })).toMatchObject({ status: 413, code: 'PAYLOAD_TOO_LARGE' })
})

test('내 활동은 로그인해야 읽는다', async () => {
    expect(await read(await mineRoute.GET())).toMatchObject({ status: 401, code: 'AUTH_REQUIRED' })
    await createPost(MEMBER)
    expect(await read(await mineRoute.GET())).toMatchObject({ status: 200, data: { posts: [{ title: '제목' }], comments: [] } })
})

test('조회와 쓰기가 실패하면 500 이고 이유를 한 번 기록하며 쓰던 값은 남기지 않는다', async () => {
    const secret = '기록에 남으면 안 되는 제목'
    const broken = spyOn(getDb().$client, 'execute').mockRejectedValue(new Error('database is down'))

    try {
        expect(await read(await postsRoute.GET(createRequest('GET')))).toMatchObject({ status: 500, code: 'INTERNAL_ERROR' })
        expect(consoleError).toHaveBeenCalledTimes(1)
        consoleError.mockClear()
        expect(await createPost(MEMBER, { ...GENERAL, title: secret })).toMatchObject({ status: 500, code: 'INTERNAL_ERROR' })
        expect(consoleError).toHaveBeenCalledTimes(1)
        expect(inspect(consoleError.mock.calls, { depth: null })).not.toContain(secret)
    } finally {
        broken.mockRestore()
    }
})
