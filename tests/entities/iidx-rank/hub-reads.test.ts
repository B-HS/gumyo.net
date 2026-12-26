import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { IIDX_COOKIE, stubIidxHub, VIEWER, VISITOR_ADDRESS } from '@tests/support/iidx-rank/stub-iidx-hub'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { readConnection, readUnchosenHubUser } = await import('@entities/iidx-rank/account/account.server')
const { readSession } = await import('@entities/iidx-rank/auth/session.server')
const { readShellViewer } = await import('@entities/iidx-rank/auth/read-shell-viewer.server')
const { getBoardCommentList, getBoardPost, getBoardPostList, getMyBoardActivity, getPublicBoardPost } =
    await import('@entities/iidx-rank/board/board.server')
const { getCatalog } = await import('@entities/iidx-rank/catalog/catalog.server')
const { getChecker } = await import('@entities/iidx-rank/checker/checker.server')
const { getImportStatus } = await import('@entities/iidx-rank/eamusement/eamusement.server')
const { getDisplayPreferences } = await import('@entities/iidx-rank/preferences/preferences.server')
const { getMyProfile, getProfile, getProfileRecords, getPublicProfile, getUserList } = await import('@entities/iidx-rank/profile/profile.server')

const POST_ID = '11111111-1111-4111-8111-111111111111'
const GENERATION = '3:2026-12-25T18:00:00.000Z'
const CATALOG = {
    charts: [],
    source: { updatedAt: '2026-12-24', fetchedAt: '2026-12-25T18:00:00.000Z', chartCount: 0, status: 'empty', url: 'https://example.test/list' },
}
const PAGINATION = { page: 2, limit: 20, total: 0, totalPages: 0 }
const PROFILE = {
    handle: 'player',
    name: '홍길동',
    bio: '',
    avatarUrl: null,
    isPublic: true,
    followerCount: 0,
    followingCount: 0,
    playedCount: 0,
    isOwner: true,
    isFollowing: false,
    eamusement: null,
}
const POST = {
    id: POST_ID,
    kind: 'general',
    title: '제목',
    author: { handle: 'player', name: '홍길동', avatarUrl: null, isPublic: true },
    commentCount: 0,
    createdAt: '2026-12-24T19:56:04.326Z',
    updatedAt: '2026-12-24T19:56:04.326Z',
    content: { type: 'doc' },
    canEdit: true,
    canDelete: true,
}

const AS_VIEWER = { cookie: IIDX_COOKIE, visitor: VISITOR_ADDRESS, cache: 'no-store', next: undefined } as const
const AS_ANYBODY = { ...AS_VIEWER, cookie: null } as const

const answerWith = (data: unknown) => () => createDataResponse(data)

afterEach(() => {
    mock.restore()
    delete process.env.HUB_API_URL
})

describe('보는 사람의 자료', () => {
    test.each([
        ['기록', getChecker, '/records', { userId: VIEWER.id, records: [] }],
        ['표시 설정', getDisplayPreferences, '/preferences/display', { userId: VIEWER.id, preferences: { versionDisplay: 'logo', logoOpacity: 10 } }],
        ['가져오기 상태', getImportStatus, '/import/status', { latest: null }],
        ['내 게시판 활동', getMyBoardActivity, '/board/mine', { posts: [], comments: [] }],
        [
            '내 프로필',
            getMyProfile,
            '/profiles/me',
            { userId: VIEWER.id, handle: 'player', name: '홍길동', bio: '', avatarKey: null, avatarUrl: null, isPublic: false },
        ],
        ['프로필', () => getProfile('player'), '/profiles/player', PROFILE],
        ['프로필의 기록', () => getProfileRecords('player'), '/profiles/player/records', { records: [] }],
        ['글', () => getBoardPost(POST_ID), `/board/posts/${POST_ID}`, POST],
        ['글 목록', () => getBoardPostList(2), '/board/posts?page=2', { notices: [], posts: [], pagination: PAGINATION }],
        ['댓글', () => getBoardCommentList(POST_ID, 2), `/board/posts/${POST_ID}/comments?page=2`, { comments: [], pagination: PAGINATION }],
    ] satisfies [string, () => Promise<unknown>, string, unknown][])(
        '%s 은 이 사이트의 쿠키와 방문자의 주소로 읽고 저장하지 않는다',
        async (_name, read, path, data) => {
            const { readRequests } = stubIidxHub({ [path.split('?')[0] ?? path]: answerWith(data) })

            expect<unknown>(await read()).toEqual(data)
            expect(readRequests()).toEqual([{ path, ...AS_VIEWER }])
        },
    )

    test.each([
        ['한도를 넘은 것', 429, 'RATE_LIMITED'],
        ['점검', 503, 'PROFILE_UNAVAILABLE'],
        ['끝난 로그인', 401, 'AUTH_REQUIRED'],
    ])('%s 은 없는 글이나 프로필로 보지 않는다', async (_name, status, code) => {
        const fail = () => createErrorResponse(status, code, '거절')
        stubIidxHub({ [`/board/posts/${POST_ID}`]: fail, '/profiles/player': fail, '/board/posts': fail })

        await expect(getBoardPost(POST_ID)).rejects.toMatchObject({ status, code })
        await expect(getPublicProfile('player')).rejects.toMatchObject({ status, code })
        await expect(getBoardPostList(1)).rejects.toMatchObject({ status, code })
    })
})

describe('누구에게나 같은 자료', () => {
    test('메타데이터의 글과 프로필은 로그인 쿠키 없이 읽는다', async () => {
        const { readRequests } = stubIidxHub({ [`/board/posts/${POST_ID}`]: answerWith(POST), '/profiles/player': answerWith(PROFILE) })

        await getPublicBoardPost(POST_ID)
        await getPublicProfile('player')

        expect(readRequests()).toEqual([
            { path: `/board/posts/${POST_ID}`, ...AS_ANYBODY },
            { path: '/profiles/player', ...AS_ANYBODY },
        ])
    })

    test('사용자 목록은 저장하지 않는다. 비공개로 바꾼 사람이 바로 빠져야 한다', async () => {
        const { readRequests } = stubIidxHub({ '/users': answerWith({ users: [], pagination: PAGINATION }) })

        await getUserList(2)

        expect(readRequests()).toEqual([{ path: '/users?page=2', ...AS_ANYBODY }])
    })

    test('없는 글과 프로필은 null 이고 형식이 틀린 이름은 묻지 않는다', async () => {
        const { readRequests } = stubIidxHub({})

        expect(await getBoardPost(POST_ID)).toBeNull()
        expect(await getProfile('nobody')).toBeNull()
        expect(readRequests()).toHaveLength(2)

        expect(await Promise.all([getBoardPost('../mine'), getPublicBoardPost('1'), getProfile('Player'), getPublicProfile('me/..')])).toEqual([
            null,
            null,
            null,
            null,
        ])
        expect(readRequests()).toHaveLength(2)
    })
})

describe('곡 목록', () => {
    test('번호는 매번 묻고 목록은 번호를 열쇠로 5분 저장한다', async () => {
        const { readRequests } = stubIidxHub({ '/catalog/state': answerWith({ generation: GENERATION }), '/catalog': answerWith(CATALOG) })

        expect<unknown>(await getCatalog()).toEqual(CATALOG)
        expect(readRequests()).toEqual([
            { path: '/catalog/state', ...AS_ANYBODY },
            {
                path: `/catalog?generation=${encodeURIComponent(GENERATION)}`,
                cookie: null,
                visitor: null,
                cache: undefined,
                next: { revalidate: 300, tags: [] },
            },
        ])
    })

    test('번호를 읽지 못하면 빈 목록 대신 실패한다', async () => {
        const { readRequests } = stubIidxHub({ '/catalog/state': () => createErrorResponse(503, 'CATALOG_UNAVAILABLE', '실패') })

        await expect(getCatalog()).rejects.toMatchObject({ status: 503, code: 'CATALOG_UNAVAILABLE' })
        expect(readRequests()).toHaveLength(1)
    })
})

describe('세션', () => {
    const SESSION = { session: { expiresAt: '2027-01-01T00:00:00.000Z' }, user: { ...VIEWER, emailVerified: false, image: null } }

    test('연장하지 않고 읽고 화면이 쓰는 값만 남긴다', async () => {
        const { readRequests } = stubIidxHub({ '/auth/get-session': () => Response.json(SESSION) })

        expect(await readSession()).toEqual({ user: VIEWER })
        expect(await readShellViewer()).toEqual({ id: VIEWER.id, name: VIEWER.name, email: VIEWER.email })
        expect(readRequests()[0]).toEqual({ path: '/auth/get-session?disableRefresh=true', ...AS_VIEWER })
    })

    test('이 사이트의 쿠키가 없으면 묻지 않고, 계정이 없는 로그인은 비로그인이다', async () => {
        const { readRequests } = stubIidxHub({}, { hasCookie: false })
        expect(await readSession()).toBeNull()
        expect(readRequests()).toEqual([])

        mock.restore()
        stubIidxHub({ '/auth/get-session': () => Response.json(null) })
        expect(await readShellViewer()).toBeNull()
    })

    test.each([
        ['한도', () => Response.json({ message: 'Too many requests' }, { status: 429 }), 429],
        ['점검', () => createErrorResponse(503, 'AUTH_UNAVAILABLE', '실패'), 503],
    ])('%s 으로 읽지 못한 것은 비로그인과 나눈다', async (_name, answer, status) => {
        stubIidxHub({ '/auth/get-session': answer })

        await expect(readSession()).rejects.toMatchObject({ status })
        expect(await readShellViewer()).toBeUndefined()
    })

    test('사용자의 id 가 계정의 것이 아니면 읽지 못한 것이다', async () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => undefined)
        stubIidxHub({ '/auth/get-session': () => Response.json({ user: { ...VIEWER, id: 'hub-user' } }) })

        await expect(readSession()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
        expect(consoleError).toHaveBeenCalled()
    })
})

describe('고른 계정', () => {
    const HUB = { name: '홍길동', email: 'pl***@example.test', mark: '0123456789abcdef0123456789abcdef' }
    const ACCOUNT = { handle: 'player', email: null, hasPassword: false, linkedAt: '2026-12-26T00:00:00.000Z', isEmpty: true }

    test('보는 사람으로 읽고, 고르지 않은 hub 사용자만 셸에 알린다', async () => {
        const { readRequests } = stubIidxHub({ '/account': answerWith({ hub: HUB, account: null }) })
        expect(await readUnchosenHubUser()).toEqual(HUB)
        expect(readRequests()).toEqual([{ path: '/account', ...AS_VIEWER }])

        mock.restore()
        stubIidxHub({ '/account': answerWith({ hub: HUB, account: ACCOUNT }) })
        expect(await readUnchosenHubUser()).toBeNull()
    })

    test('쿠키가 없거나 끝난 세션이면 null 이다', async () => {
        const { readRequests } = stubIidxHub({}, { hasCookie: false })
        expect(await readConnection()).toBeNull()
        expect(readRequests()).toEqual([])

        mock.restore()
        stubIidxHub({ '/account': () => createErrorResponse(401, 'AUTH_REQUIRED', '실패') })
        expect(await readConnection()).toBeNull()
    })

    test.each([429, 503])('%i 는 비로그인으로 보지 않고, 셸은 기록만 남긴다', async (status) => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => undefined)
        stubIidxHub({ '/account': () => createErrorResponse(status, 'SERVICE_UNAVAILABLE', '실패') })

        await expect(readConnection()).rejects.toMatchObject({ status })
        expect(await readUnchosenHubUser()).toBeNull()
        expect(consoleError).toHaveBeenCalledTimes(1)
    })
})
