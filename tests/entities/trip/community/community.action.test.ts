import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { COMMENT_ID, HUB_PROFILE_SETTINGS, POST_ID } from '@tests/support/trip/hub-community'
import { TRIP_ID } from '@tests/support/trip/hub-trip'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const LOGIN_COOKIE = 'better-auth.session_token=token'
const VISITOR_ADDRESS = '203.0.113.7'
const SIGNED_UP_USER_ID = 'k3JhT9vQxW2mZpL7sRbN4cYfA8dGuE1o'
const ID = '00000000-0000-4000-8050-000000000001'
const BOARD_PAGE = '/sites/trip/[locale]/(shell)/boards/[key]'
const POST_PAGE = `${BOARD_PAGE}/[postId]`
const PROFILE_PAGES = ['/sites/trip/[locale]/(shell)/settings/profile', '/sites/trip/[locale]/(shell)/u/[username]']
const AI_PAGES = ['/sites/trip/[locale]/(shell)/settings/ai']
const SHARE_PAGES = ['/sites/trip/[locale]/(shell)/s/[slug]', '/sites/trip/[locale]/(print)/s/[slug]/print']
const BODY = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '본문' }] }] }
const POST_INPUT = { title: ' 제목 ', body: BODY, tripId: TRIP_ID, rating: 4 }
const POST_VALUES = { title: '제목', body: BODY, tripId: TRIP_ID, rating: 4 }
const PLACE = { id: POST_ID, boardKey: 'free' }
const LIKE = { count: 1, liked: true }
const BLOCK = { blockerId: 'user-1', blockedId: SIGNED_UP_USER_ID }
const JOB = { jobId: ID, conversationId: ID }
const QUESTION = { tripId: TRIP_ID, provider: 'openai', model: 'gpt', prompt: '질문' } as const

const revalidatePath = mock<(path: string, type: string) => void>()
const redirectToLogin = mock(async () => {
    throw Object.assign(new Error('login'), { digest: 'NEXT_REDIRECT;replace;/login;307;' })
})
void mock.module('next/cache', () => ({ revalidatePath }))
void mock.module('next/headers', () => ({ headers: async () => new Headers({ 'Cookie': LOGIN_COOKIE, 'X-Forwarded-For': VISITOR_ADDRESS }) }))
void mock.module('@entities/trip/auth/session.server', () => ({ redirectToLogin, redirectToWelcome: mock() }))

const community = await import('@entities/trip/community/community.action')
const profile = await import('@entities/trip/profile/profile.action')
const report = await import('@entities/trip/report/report.action')
const ai = await import('@entities/trip/ai/ai.action')

type ActionCase = { run: () => Promise<unknown>; request: string; body?: unknown; data: unknown; pages?: string[] }

const CASES: Record<string, ActionCase> = {
    createPost: {
        run: () => community.createPostAction({ ...POST_INPUT, boardKey: 'free' }),
        request: 'POST /posts',
        body: { ...POST_VALUES, boardKey: 'free' },
        data: PLACE,
        pages: [BOARD_PAGE],
    },
    updatePost: {
        run: () => community.updatePostAction(POST_ID, POST_INPUT),
        request: `PATCH /posts/${POST_ID}`,
        body: POST_VALUES,
        data: PLACE,
        pages: [BOARD_PAGE, POST_PAGE],
    },
    deletePost: { run: () => community.deletePostAction(POST_ID), request: `DELETE /posts/${POST_ID}`, data: PLACE, pages: [BOARD_PAGE] },
    togglePostLike: {
        run: () => community.togglePostLikeAction(POST_ID, true),
        request: `PUT /posts/${POST_ID}/like`,
        body: { liked: true },
        data: LIKE,
    },
    createComment: {
        run: () => community.createCommentAction(POST_ID, { body: ' 댓글 ' }),
        request: `POST /posts/${POST_ID}/comments`,
        body: { parentId: null, body: '댓글' },
        data: { id: COMMENT_ID },
    },
    deleteComment: {
        run: () => community.deleteCommentAction(COMMENT_ID),
        request: `DELETE /comments/${COMMENT_ID}`,
        data: { id: COMMENT_ID, postId: POST_ID },
        pages: [POST_PAGE],
    },
    updateComment: {
        run: () => community.updateCommentAction(COMMENT_ID, ' 고친 댓글 '),
        request: `PATCH /comments/${COMMENT_ID}`,
        body: { body: '고친 댓글' },
        data: { id: COMMENT_ID, postId: POST_ID },
        pages: [POST_PAGE],
    },
    acceptComment: {
        run: () => community.acceptCommentAction(POST_ID, COMMENT_ID),
        request: `PUT /posts/${POST_ID}/accepted-comment`,
        body: { commentId: COMMENT_ID },
        data: { id: COMMENT_ID },
        pages: [POST_PAGE],
    },
    blockUser: { run: () => community.blockUserAction(SIGNED_UP_USER_ID), request: `PUT /me/blocks/${SIGNED_UP_USER_ID}`, data: BLOCK },
    unblockUser: { run: () => community.unblockUserAction(SIGNED_UP_USER_ID), request: `DELETE /me/blocks/${SIGNED_UP_USER_ID}`, data: BLOCK },
    updateProfile: {
        run: () => profile.updateProfileAction({ name: ' 현석 ', avatarUploadId: null }),
        request: 'PATCH /me/profile',
        body: { name: '현석', bio: null, avatarUploadId: null },
        data: HUB_PROFILE_SETTINGS,
        pages: PROFILE_PAGES,
    },
    changeUsername: {
        run: () => profile.changeUsernameAction(' Hyun.Seok '),
        request: 'PUT /me/username',
        body: { username: 'hyun.seok' },
        data: HUB_PROFILE_SETTINGS,
        pages: PROFILE_PAGES,
    },
    submitReport: {
        run: () => report.submitReportAction({ kind: 'user', targetId: SIGNED_UP_USER_ID, reason: 'spam' }),
        request: 'POST /reports',
        body: { kind: 'user', targetId: SIGNED_UP_USER_ID, reason: 'spam', memo: null },
        data: { id: ID },
    },
    hideReportTarget: {
        run: () => report.hideReportTargetAction(ID),
        request: `POST /admin/reports/${ID}/hide`,
        data: { id: ID, status: 'hidden', postId: POST_ID },
        pages: [BOARD_PAGE, POST_PAGE],
    },
    dismissReport: {
        run: () => report.dismissReportAction(ID),
        request: `POST /admin/reports/${ID}/dismiss`,
        data: { id: ID, status: 'dismissed' },
    },
    banReportedUser: { run: () => report.banReportedUserAction(ID), request: `POST /admin/reports/${ID}/ban`, data: { id: ID, status: 'banned' } },
    reopenReport: {
        run: () => report.reopenReportAction(ID),
        request: `POST /admin/reports/${ID}/reopen`,
        data: { id: ID, status: 'open', postId: null },
    },
    restorePost: {
        run: () => report.restorePostAction(POST_ID),
        request: `POST /admin/posts/${POST_ID}/restore`,
        data: { id: POST_ID },
        pages: [BOARD_PAGE, POST_PAGE],
    },
    banUser: {
        run: () => report.banUserAction(SIGNED_UP_USER_ID),
        request: `PUT /admin/users/${SIGNED_UP_USER_ID}/ban`,
        data: { userId: SIGNED_UP_USER_ID },
    },
    unbanUser: {
        run: () => report.unbanUserAction(SIGNED_UP_USER_ID),
        request: `DELETE /admin/users/${SIGNED_UP_USER_ID}/ban`,
        data: { userId: SIGNED_UP_USER_ID },
    },
    saveAiKey: {
        run: () => ai.saveAiKeyAction({ provider: 'openai', key: ' sk-local-key ' }),
        request: 'PUT /ai/keys/openai',
        body: { key: 'sk-local-key' },
        data: { provider: 'openai', hint: '-key' },
        pages: AI_PAGES,
    },
    deleteAiKey: { run: () => ai.deleteAiKeyAction('ollama'), request: 'DELETE /ai/keys/ollama', data: { provider: 'ollama' }, pages: AI_PAGES },
    createAiJob: {
        run: () => ai.createAiJobAction(QUESTION),
        request: 'POST /ai/jobs',
        body: { ...QUESTION, kind: 'question' },
        data: { ...JOB, messageId: ID },
    },
    retryAiJob: { run: () => ai.retryAiJobAction(ID), request: `POST /ai/jobs/${ID}/retry`, data: JOB },
    decideAiProposal: {
        run: () => ai.decideAiProposalAction({ proposalId: ID, decision: 'approve' }),
        request: `POST /ai/proposals/${ID}/decision`,
        body: { decision: 'approve' },
        data: { status: 'approved' },
    },
    applyAiProposal: {
        run: () => ai.applyAiProposalAction(ID),
        request: `POST /ai/proposals/${ID}/apply`,
        data: { status: 'applied', tripId: TRIP_ID },
        pages: SHARE_PAGES,
    },
}

beforeEach(() => {
    revalidatePath.mockClear()
    redirectToLogin.mockClear()
})

afterEach(() => {
    mock.restore()
})

test('모든 Action 을 시험한다', () => {
    const names = [community, profile, report, ai].flatMap((module) => Object.keys(module))

    expect(names.map((name) => name.replace(/Action$/, '')).toSorted()).toEqual(Object.keys(CASES).toSorted())
})

test.each(Object.entries(CASES))(
    '%s 는 확인한 입력을 hub 에 보내고 바뀐 화면을 다시 만든다',
    async (_name, { run, request, body, data, pages = [] }) => {
        const calls = stubHub(() => createDataResponse(data))

        expect(await run()).toEqual({ success: true, data })
        expect(calls.map((call) => [`${call.method} ${call.path.replace('/api/trip', '')}`, call.body])).toEqual([[request, body]])
        expect(calls[0]?.headers.get('Cookie')).toBe(LOGIN_COOKIE)
        expect(calls[0]?.headers.get('X-Forwarded-For')).toBe(VISITOR_ADDRESS)
        expect(calls[0]?.init.cache).toBe('no-store')
        expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual(pages)
    },
)

test.each(Object.entries(CASES))('%s 를 hub 가 거절하면 이유를 전하고 화면을 다시 만들지 않는다', async (_name, { run }) => {
    stubHub(() => createErrorResponse(403, 'FORBIDDEN', 'error.forbidden'))

    expect(await run()).toEqual({ success: false, error: { code: 'FORBIDDEN', message: 'error.forbidden', status: 403 } })
    expect(revalidatePath).not.toHaveBeenCalled()
})

test.each(Object.entries(CASES))('%s 는 로그인하지 않았으면 로그인 화면으로 보낸다', async (_name, { run }) => {
    stubHub(() => createErrorResponse(401, 'UNAUTHORIZED', 'error.unauthorized'))

    await expect(run()).rejects.toThrow('login')
    expect(redirectToLogin).toHaveBeenCalledTimes(1)
})

test('비공개 여행에 제안을 적용하면 화면을 다시 만들지 않는다', async () => {
    stubHub(() => createDataResponse({ status: 'applied', tripId: TRIP_ID }))

    expect(await ai.applyAiProposalAction(ID, false)).toMatchObject({ success: true })
    expect(revalidatePath).not.toHaveBeenCalled()
})

test('숨기거나 되살린 것이 없으면 화면을 다시 만들지 않는다', async () => {
    stubHub(() => createDataResponse({ id: ID, status: 'hidden', postId: null }))
    await report.hideReportTargetAction(ID)

    expect(revalidatePath).not.toHaveBeenCalled()
})

test('틀린 입력은 보내지 않고 문구의 키를 돌려준다', async () => {
    const calls = stubHub(() => createDataResponse(null))
    const refused: [() => Promise<unknown>, unknown][] = [
        [() => community.createPostAction({ ...POST_INPUT, boardKey: '' }), 'validation.boardRequired'],
        [() => community.updatePostAction(POST_ID, { ...POST_INPUT, body: { type: 'doc' } }), expect.stringMatching(/^validation\./)],
        [() => community.createCommentAction(POST_ID, { body: ' ' }), 'validation.commentRequired'],
        [() => profile.changeUsernameAction('a b c'), 'validation.usernamePattern'],
        [() => report.submitReportAction({ kind: 'user', targetId: '', reason: 'spam' }), 'validation.reportTargetNotFound'],
        [() => community.deletePostAction('..'), expect.any(String)],
        [() => community.blockUserAction('..'), expect.any(String)],
        [() => report.restorePostAction('post-1'), expect.any(String)],
        [() => report.banUserAction(''), expect.any(String)],
        [() => ai.retryAiJobAction('../keys'), expect.any(String)],
    ]
    for (const [run, message] of refused) expect(await run()).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR', message } })
    expect(calls).toEqual([])
})
