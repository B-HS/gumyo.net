import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql-proxy'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'

type Query = { sql: string; params: unknown[] }

const VIEWER_ID = 'viewer-1'
const AUTHOR_ID = 'author-1'
const POST_ID = 'post-1'
const CREATED_AT = '2026-12-25 00:00:00.000'
const BOARD_ROW = ['board-1', 'free', '자유게시판', 'free', null, 0, CREATED_AT]
const NOT_DELETED = '`trip_post`.`deleted_at` is null'
const NOT_BLOCKED = '`trip_post`.`author_id` not in (select `blocked_id` from `trip_user_block` where `trip_user_block`.`blocker_id` = ?)'

const queries: Query[] = []
const results: unknown[][] = []
let queryFailure: Error | null = null

const db = drizzle(async (sql, params) => {
    queries.push({ sql, params })
    if (queryFailure !== null) throw queryFailure
    return { rows: results.shift() ?? [] }
})

mock.module('@shared/trip/server/db/client', () => ({ getDb: () => db }))

const { createPost, deletePost, findLatestPosts, findPostDetail, findPostPage, findPostsByAuthor, findPublicPostsForSitemap, restorePost } =
    await import('@entities/trip/community/post.repository')
const { assertPostEdit, assertPostManage, assertPostVisible, assertTripAttachable } = await import('@entities/trip/community/community.access')

const createListRow = (acceptedCommentId: string | null = null) => [...[POST_ID, '제목', '발췌', 'trip-1', 3, 2, 1, acceptedCommentId, CREATED_AT]]
const AUTHOR_ROW = [AUTHOR_ID, '현석', 'hyunseok', null]

const createDetailRow = (body: unknown, tripRow: unknown[]) => [
    ...createListRow(),
    body,
    CREATED_AT,
    ...['free', '자유게시판', 'free'],
    ...AUTHOR_ROW,
    ...tripRow,
]
const createStoredPostRow = () => [
    ...[POST_ID, 'board-1', AUTHOR_ID, '제목', '{}', '발췌', null, 0, 0, 0, null, null, CREATED_AT, CREATED_AT],
    ...['free', 'free'],
]
const createDocument = (...content: RichTextDocument[]): RichTextDocument => ({ type: 'doc', content })
const createParagraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })

beforeEach(() => {
    queries.length = 0
    results.length = 0
    queryFailure = null
})

test('화면이 읽는 조회가 실패하면 검색어와 사용자가 오류와 기록에 남지 않는다', async () => {
    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    queryFailure = new Error('connection lost')

    const error: unknown = await findPostPage({ boardKey: 'free', page: 1, q: 'secret-term', viewerId: VIEWER_ID }).catch((reason: unknown) => reason)
    const logged = Bun.inspect(logError.mock.calls)
    logError.mockRestore()

    expect(error).toMatchObject({ name: 'ApiError', code: 'INTERNAL_ERROR' })
    expect(Bun.inspect(error)).not.toContain('secret-term')
    expect(logged).not.toContain('secret-term')
    expect(logged).not.toContain(VIEWER_ID)
})

describe('볼 수 있는 글의 조건', () => {
    test('목록, 개수, 최근 글, 작성자의 글, 상세가 지운 글과 차단한 사람의 글을 뺀다', async () => {
        await findPostPage({ boardKey: 'free', page: 1, q: '', viewerId: VIEWER_ID })
        await findPostsByAuthor(AUTHOR_ID, 1, VIEWER_ID)
        await findLatestPosts(8, 'review', VIEWER_ID)
        await findPostDetail(POST_ID, VIEWER_ID)
        await assertPostVisible(POST_ID, VIEWER_ID).catch(() => null)

        expect(queries).toHaveLength(7)
        queries.forEach(({ sql, params }) => {
            expect(sql).toContain(NOT_DELETED)
            expect(sql).toContain(NOT_BLOCKED)
            expect(params).toContain(VIEWER_ID)
        })
    })

    test('로그인하지 않으면 지운 글만 뺀다', async () => {
        await findLatestPosts(8)

        expect(queries[0]?.sql).toContain(NOT_DELETED)
        expect(queries[0]?.sql).not.toContain('trip_user_block')
    })

    test('보이지 않는 글은 없는 글로 답한다', async () => {
        await expect(assertPostVisible(POST_ID, null)).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'error.postNotFound' })
        expect(await findPostDetail(POST_ID)).toBeNull()
    })

    test('사이트맵은 정지된 사람의 글을 빼고 최근에 고친 2,000개까지만 읽는다', async () => {
        await findPublicPostsForSitemap()

        expect(queries[0]?.sql).toContain(NOT_DELETED)
        expect(queries[0]?.sql).toContain('`trip_user`.`banned` = ?')
        expect(queries[0]?.sql).toContain('order by `trip_post`.`updated_at` desc limit ?')
        expect(queries[0]?.params).toEqual([false, 2000])
    })
})

describe('글 목록', () => {
    test('범위를 넘은 쪽은 마지막 쪽으로 당긴다', async () => {
        results.push([[41]], [[...createListRow('comment-1'), 'free', 'free', ...AUTHOR_ROW]])

        const { data, pagination } = await findPostPage({ boardKey: 'free', page: 9, q: '' })

        expect(pagination).toEqual({ page: 3, limit: 20, total: 41, totalPages: 3 })
        expect(queries[1]?.params.slice(-2)).toEqual([20, 40])
        expect(data).toEqual([
            {
                id: POST_ID,
                title: '제목',
                excerpt: '발췌',
                tripId: 'trip-1',
                viewCount: 3,
                likeCount: 2,
                commentCount: 1,
                boardKey: 'free',
                boardKind: 'free',
                author: { id: AUTHOR_ID, name: '현석', username: 'hyunseok', image: null },
                hasAcceptedComment: true,
                createdAt: '2026-12-25T00:00:00.000Z',
            },
        ])
    })

    test('검색어의 와일드카드를 글자로 찾는다', async () => {
        await findPostPage({ boardKey: 'free', page: 1, q: '100%_\\' })

        expect(queries[0]?.params).toContain('%100\\%\\_\\\\%')
    })
})

describe('글 상세', () => {
    const BODY = createDocument(createParagraph('본문'))

    test('비공개로 바뀐 여행은 공유 주소를 빼고 돌려준다', async () => {
        results.push([createDetailRow(BODY, ['trip-1', '오사카', 'osaka', 0])], [createDetailRow(BODY, ['trip-1', '오사카', 'osaka', 1])])

        expect((await findPostDetail(POST_ID))?.trip).toEqual({ id: 'trip-1', title: '오사카', shareSlug: null, isPublic: false })
        expect((await findPostDetail(POST_ID))?.trip?.shareSlug).toBe('osaka')
    })

    test('저장된 본문에서 허용하지 않는 그림만 빼고 나머지를 남긴다', async () => {
        const image = { type: 'image', attrs: { src: 'javascript:alert(1)' } }
        results.push([createDetailRow(createDocument(createParagraph('본문'), image), [null, null, null, null])])

        const post = await findPostDetail(POST_ID)

        expect(post?.body).toEqual(BODY)
        expect(post?.trip).toBeNull()
    })

    test('읽을 수 없는 본문은 빈 문서가 된다', async () => {
        results.push([createDetailRow({ type: 'unknown' }, [null, null, null, null])])

        expect((await findPostDetail(POST_ID))?.body).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] })
    })
})

describe('글 저장과 삭제', () => {
    const VALUES = {
        boardKey: 'free',
        title: '제목',
        tripId: null,
        body: createDocument(createParagraph('첫  줄'), createParagraph('가'.repeat(400))),
    }

    test('본문에서 300자 발췌를 만들어 함께 저장한다', async () => {
        results.push([BOARD_ROW], [{ insertId: 0, affectedRows: 1 }])

        await createPost(AUTHOR_ID, VALUES)

        expect(queries[1]?.params).toContain(JSON.stringify(VALUES.body))
        expect(queries[1]?.params).toContain(`첫 줄 ${'가'.repeat(296)}`)
    })

    test('없는 게시판에는 저장하지 않는다', async () => {
        await expect(createPost(AUTHOR_ID, VALUES)).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'error.boardNotFound' })
        expect(queries).toHaveLength(1)
    })

    test('지우기는 지우지 않은 글에만, 되살리기는 지운 글에만 한다', async () => {
        results.push([{ affectedRows: 1 }], [{ affectedRows: 1 }], [{ affectedRows: 0 }])

        expect(await deletePost(POST_ID)).toEqual({ id: POST_ID })
        expect(await restorePost(POST_ID)).toEqual({ id: POST_ID })
        await expect(deletePost(POST_ID)).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'error.postNotFound' })

        expect(queries[0]?.sql).toEndWith(`${NOT_DELETED})`)
        expect(queries[1]?.sql).toEndWith('`trip_post`.`deleted_at` is not null)')
    })
})

describe('글의 권한', () => {
    test('관리자는 남의 글을 지울 수 있지만 고칠 수 없다', async () => {
        const admin = { id: 'admin-1', role: 'admin' }
        results.push([createStoredPostRow()], [createStoredPostRow()], [createStoredPostRow()])

        await expect(assertPostEdit(POST_ID, admin)).rejects.toMatchObject({ code: 'FORBIDDEN' })
        expect(await assertPostManage(POST_ID, admin)).toMatchObject({ id: POST_ID, boardKey: 'free' })
        await expect(assertPostManage(POST_ID, { id: 'other-1', role: 'user' })).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })

    test('내 여행이거나 공개된 여행만 붙일 수 있다', async () => {
        results.push([[AUTHOR_ID, 0]], [[AUTHOR_ID, 0]], [[AUTHOR_ID, 1]])

        await expect(assertTripAttachable('trip-1', { id: 'other-1' })).rejects.toMatchObject({ code: 'FORBIDDEN' })
        expect(await assertTripAttachable('trip-1', { id: AUTHOR_ID })).toEqual({ ownerId: AUTHOR_ID, isPublic: false })
        expect(await assertTripAttachable('trip-1', { id: 'other-1' })).toEqual({ ownerId: AUTHOR_ID, isPublic: true })
    })
})
