import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import type { PostDetail } from '@entities/trip/community/community.type'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import {
    EMPTY_COMMUNITY_HOME,
    HUB_AUTHOR,
    HUB_BOARD,
    HUB_COMMENT,
    HUB_POST,
    HUB_POST_DETAIL,
    HUB_POST_PAGE,
    HUB_PROFILE,
    HUB_PROFILE_SETTINGS,
    HUB_REPORT_PAGE,
    POST_ID,
} from '@tests/support/trip/hub-community'
import { HUB_TRIP_CARD, TRIP_TIME } from '@tests/support/trip/hub-trip'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const LOGIN_COOKIE = 'better-auth.session_token=token'
const VISITOR_ADDRESS = '203.0.113.7'
const TRIP_PAGE = { items: [HUB_TRIP_CARD], page: 1, pageSize: 20, total: 1, pageCount: 1 }
const HOME = { ...EMPTY_COMMUNITY_HOME, recent: [HUB_TRIP_CARD], reviews: [HUB_POST] }
const TOKEN = {
    id: 'token-1',
    tokenPrefix: 'trip_pat_abcdefgh',
    tokenLast4: '6789',
    label: 'CI',
    scopes: ['trips:read'],
    expiresAt: null,
    revokedAt: TRIP_TIME,
}

void mock.module('next/headers', () => ({ headers: async () => new Headers({ 'Cookie': LOGIN_COOKIE, 'X-Forwarded-For': VISITOR_ADDRESS }) }))

const community = await import('@entities/trip/community/community.server')
const profile = await import('@entities/trip/profile/profile.server')
const { readCommunityHome, readIntroHome } = await import('@entities/trip/home/home.server')
const { readPublicAddresses } = await import('@entities/trip/sitemap/sitemap.server')
const { readAiKeys } = await import('@entities/trip/ai/ai.server')
const { readApiTokens } = await import('@entities/trip/developer-api/token.server')

type ReadCase = [name: string, read: () => Promise<unknown>, path: string, answer: unknown]

const VIEWER_READS: ReadCase[] = [
    ['커뮤니티 홈', readCommunityHome, '/home', HOME],
    ['게시판마다 최신 글', community.readBoardPreviews, '/boards?preview=5', [{ ...HUB_BOARD, posts: [HUB_POST] }]],
    ['글 목록', () => community.readPostPage({ boardKey: 'free', q: 'a&b', page: 2 }), '/posts?board=free&q=a%26b&page=2', HUB_POST_PAGE],
    ['글', () => community.getPostDetail(POST_ID), `/posts/${POST_ID}`, HUB_POST_DETAIL],
    ['댓글', () => community.readComments(POST_ID), `/posts/${POST_ID}/comments`, [HUB_COMMENT]],
    ['글의 좋아요', () => community.readPostLike(POST_ID), `/posts/${POST_ID}/like`, { count: 1, liked: true }],
    ['차단한 사람', community.readBlockedUsers, '/me/blocks', [HUB_AUTHOR]],
    ['신고', () => community.readOpenReports(3), '/admin/reports?page=3', HUB_REPORT_PAGE],
    ['프로필', () => profile.getProfileByUsername('hyun.seok'), '/profiles/hyun.seok', { ...HUB_PROFILE, isBanned: true }],
    ['프로필의 글', () => profile.readProfilePosts({ username: '가', page: 2 }), '/profiles/%EA%B0%80/posts?page=2', HUB_POST_PAGE],
    ['내 프로필', profile.readProfileSettings, '/me/profile', HUB_PROFILE_SETTINGS],
    ['AI 키', readAiKeys, '/ai/keys', [{ provider: 'openai', hint: '1234' }]],
]
const PUBLIC_READS: ReadCase[] = [
    ['소개 화면', readIntroHome, '/home', { recent: [HUB_TRIP_CARD], posts: [HUB_POST] }],
    ['게시판', () => community.getBoardByKey('free'), '/boards/free', HUB_BOARD],
    ['프로필의 여행', () => profile.readProfileTrips({ username: 'a', page: 1 }), '/profiles/a/trips?page=1', TRIP_PAGE],
    ['좋아요한 여행', () => profile.readLikedTrips({ username: 'a', page: 1 }), '/profiles/a/liked-trips?page=1', TRIP_PAGE],
]

afterEach(() => {
    mock.restore()
})

test.each(VIEWER_READS)('%s: 보는 사람의 쿠키와 주소로 읽고 저장하지 않는다', async (_name, read, path, answer) => {
    const calls = stubHub(() => createDataResponse(answer))

    expect(await read()).toEqual(answer)
    expect(calls).toMatchObject([{ method: 'GET', path: `/api/trip${path}`, init: { cache: 'no-store' } }])
    expect([calls[0]?.headers.get('Cookie'), calls[0]?.headers.get('X-Forwarded-For')]).toEqual([LOGIN_COOKIE, VISITOR_ADDRESS])
})

test.each(PUBLIC_READS)('%s: 쿠키 없이 방문자의 주소로 읽고 저장하지 않는다', async (_name, read, path, answer) => {
    const calls = stubHub(() => createDataResponse(answer))

    expect(await read()).toEqual(answer)
    expect(calls).toMatchObject([{ method: 'GET', path: `/api/trip${path}`, init: { cache: 'no-store' } }])
    expect([calls[0]?.headers.get('Cookie'), calls[0]?.headers.get('X-Forwarded-For')]).toEqual([null, VISITOR_ADDRESS])
})

test.each([...VIEWER_READS, ...PUBLIC_READS])('%s: hub 의 실패를 없는 자료나 빈 자료로 바꾸지 않는다', async (_name, read) => {
    for (const status of [429, 503]) {
        stubHub(() => createErrorResponse(status, 'FAILED', 'error.internal'))
        await expect(read()).rejects.toMatchObject({ status })
    }
    stubHub(() => Promise.reject(new TypeError('fetch failed')))
    await expect(read()).rejects.toMatchObject({ code: 'NETWORK' })
})

test('토큰은 화면에 보이는 칸만 남긴다', async () => {
    stubHub(() => createDataResponse({ items: [{ ...TOKEN, lastUsedAt: TRIP_TIME, createdAt: TRIP_TIME }] }))

    expect(await readApiTokens()).toEqual([TOKEN] as never)
})

test('사이트맵의 주소는 쿠키 없이 읽고 한 시간 저장한다', async () => {
    const answer = {
        boards: [{ key: 'free', createdAt: TRIP_TIME }],
        trips: [{ shareSlug: 'osaka', updatedAt: TRIP_TIME }],
        posts: [{ id: POST_ID, boardKey: 'free', updatedAt: TRIP_TIME }],
        profiles: [{ username: 'hyunseok', updatedAt: TRIP_TIME }],
    }
    const calls = stubHub(() => createDataResponse(answer))

    expect(await readPublicAddresses()).toEqual(answer)
    expect(calls).toMatchObject([{ path: '/api/trip/sitemap', init: { next: { revalidate: 3600 } } }])
    expect(calls[0]?.headers.has('Cookie')).toBe(false)
})

test('없는 것은 null 이고 있을 수 없는 이름은 묻지 않는다', async () => {
    const calls = stubHub(() => createErrorResponse(404, 'NOT_FOUND', 'error.notFound'))

    expect([await community.getPostDetail(POST_ID), await community.getBoardByKey('none'), await profile.getProfileByUsername('none')]).toEqual([
        null,
        null,
        null,
    ])
    expect(calls).toHaveLength(3)
    for (const name of ['..', '.', 'a'.repeat(41)]) {
        expect([await community.getPostDetail(name), await community.getBoardByKey(name), await profile.getProfileByUsername(name)]).toEqual([
            null,
            null,
            null,
        ])
    }
    expect(calls).toHaveLength(3)
})

test('저장된 본문에서 허용하지 않는 그림만 빼고 나머지를 남긴다', async () => {
    const image = { type: 'image', attrs: { src: 'javascript:alert(1)' } }
    stubHub(() => createDataResponse({ ...HUB_POST_DETAIL, body: { type: 'doc', content: [...(HUB_POST_DETAIL.body.content ?? []), image] } }))

    expect((await community.getPostDetail(POST_ID))?.body).toEqual(HUB_POST_DETAIL.body)
})

test('읽을 수 없는 본문은 빈 문서가 된다', async () => {
    const empty: PostDetail['body'] = { type: 'doc', content: [{ type: 'paragraph' }] }
    stubHub(() => createDataResponse({ ...HUB_POST_DETAIL, body: { type: 'unknown' } }))

    expect((await community.getPostDetail(POST_ID))?.body).toEqual(empty)
})

test('방문을 세고, 세지 못해도 화면을 막지 않는다', async () => {
    const calls = stubHub(() => createDataResponse({ id: POST_ID }))
    await community.countPostView(POST_ID)
    expect(calls).toMatchObject([{ method: 'POST', path: `/api/trip/posts/${POST_ID}/view` }])
    expect(calls[0]?.headers.get('X-Forwarded-For')).toBe(VISITOR_ADDRESS)

    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    stubHub(() => createErrorResponse(503, 'SERVICE_UNAVAILABLE', 'error.internal'))
    await community.countPostView(POST_ID)
    expect(logError).toHaveBeenCalledTimes(1)
})
