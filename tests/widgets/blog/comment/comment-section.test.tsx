import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { CommentCreateRequest, CommentRecord } from '@entities/post-comment/post-comment.schema'
import { CommentCountProvider } from '@features/blog/comment-count/comment-count-provider.client'
import { CommentCount } from '@features/blog/comment-count/comment-count.client'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

type SocialRequest = { provider: string; callbackURL: string; errorCallbackURL: string }

const createComment = mock<(input: CommentCreateRequest) => Promise<ActionResult<{ commentId: number; commentCount?: number }>>>()
const requestSocial = mock<(request: SocialRequest) => Promise<{ data: { url: string } | null; error: { status: number } | null }>>(async () => ({
    data: { url: 'https://provider.example/authorize' },
    error: null,
}))
const { showSuccess, showError } = setUpFakeToast()

mock.module('@entities/post-comment/post-comment.action', () => ({
    createCommentAction: createComment,
    updateCommentAction: mock(),
    deleteCommentAction: mock(),
    adminDeleteCommentAction: mock(),
    adminHideCommentAction: mock(),
}))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { getSession: () => new Promise(() => undefined), signIn: { social: requestSocial } },
}))

const { PostCommentSection } = await import('@widgets/blog/comment/comment-section.client')

const PUBLIC_COMMENT: CommentRecord = {
    commentId: 1,
    postId: 7,
    userId: 'user-1',
    userName: '홍길동',
    userImage: null,
    comment: '',
    createdAt: '2026-12-25T00:30:00.000Z',
    updatedAt: '2026-12-25T00:30:00.000Z',
    isHide: true,
}
const OWN_COMMENT = { ...PUBLIC_COMMENT, comment: '내 비밀 댓글' }
const SESSION = { user: { id: 'user-1', name: '홍길동', email: 'hong@example.com', role: 'user' }, permissions: {} }
const LOAD_ERROR = '내 댓글을 확인하지 못했습니다'

type RenderOptions = { session?: typeof SESSION | null; isClosed?: boolean; serverComments?: CommentRecord[] }

const renderSection = ({ session, isClosed = false, serverComments = [PUBLIC_COMMENT] }: RenderOptions = {}) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retryDelay: 0, retry: false } } })
    if (session !== undefined) queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, session)
    const Wrapper = createQueryWrapper(queryClient)

    return render(
        <Wrapper>
            <CommentCountProvider initialCount={1}>
                <header>
                    <CommentCount unit='개' />
                </header>
                <PostCommentSection postId={7} serverComments={serverComments} isClosed={isClosed} />
            </CommentCountProvider>
        </Wrapper>,
    )
}

const readHeadCount = () => screen.getByRole('banner').textContent
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const write = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: '댓글' }), { target: { value } })

beforeEach(() => {
    createComment.mockReset()
    requestSocial.mockClear()
    stubHub(() => createDataResponse({ comments: [OWN_COMMENT] }))
})
afterEach(() => mock.restore())

describe('목록', () => {
    test('세션을 모르는 동안 공개 목록과 자리표시를 보인다', () => {
        const { container } = renderSection()

        expect(screen.getByRole('list', { name: '댓글' }).textContent).toContain('비밀글입니다.')
        expect(screen.getByRole('region', { name: '댓글' }).id).toBe('comments')
        expect(container.querySelector('[data-slot=comment-composer-placeholder]')).not.toBeNull()
        expect(screen.queryByRole('textbox')).toBeNull()
    })

    test('로그인한 사람에게는 개인 목록과 수정 단추로 바꾼다', async () => {
        renderSection({ session: SESSION })
        expect(screen.queryByRole('button', { name: '댓글 수정' })).toBeNull()

        expect(await screen.findByText('내 비밀 댓글')).toBeDefined()
        expect(screen.getByRole('button', { name: '댓글 수정' })).toBeDefined()
    })

    test('개인 목록을 받지 못하면 공개 목록을 두고 다시 시도하게 한다', async () => {
        const calls = stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류'))
        renderSection({ session: SESSION })

        expect(await screen.findByText(LOAD_ERROR)).toBeDefined()
        expect(screen.getByRole('list', { name: '댓글' }).textContent).toContain('비밀글입니다.')
        expect(screen.queryByRole('button', { name: '댓글 수정' })).toBeNull()
        expect(calls.map(({ path }) => path)).toEqual(['/api/blog/comments?postId=7'])

        const { promise, resolve } = Promise.withResolvers<Response>()
        stubHub(() => promise)
        await press('다시 시도')
        expect(screen.getByText(LOAD_ERROR)).toBeDefined()

        await act(async () => resolve(createDataResponse({ comments: [OWN_COMMENT] })))
        expect(await screen.findByRole('button', { name: '댓글 수정' })).toBeDefined()
        expect(screen.queryByText(LOAD_ERROR)).toBeNull()
    })

    test('댓글이 없으면 빈 안내를 보이고 닫힌 글에는 입력칸 대신 이유를 보인다', () => {
        renderSection({ session: null, isClosed: true, serverComments: [] })

        expect(screen.getByText('아직 댓글이 없습니다')).toBeDefined()
        expect(screen.getByText('댓글이 닫힌 글입니다')).toBeDefined()
        expect(screen.queryByRole('link')).toBeNull()
        expect(screen.queryByRole('textbox')).toBeNull()
    })
})

describe('쓰기', () => {
    test('비밀 댓글을 보내고 응답의 수로 머리의 수를 맞춘 뒤 폼을 비운다', async () => {
        createComment.mockResolvedValue({ success: true, data: { commentId: 2, commentCount: 5 } })
        renderSection({ session: SESSION })
        write(' 새 댓글 ')
        await act(async () => fireEvent.click(screen.getByRole('checkbox', { name: '비밀 댓글' })))
        await press('등록')

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('댓글이 작성되었습니다'))
        expect(createComment.mock.calls).toEqual([[{ postId: 7, comment: '새 댓글', isHide: true }]])
        expect(readHeadCount()).toBe('5개')
        expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('')
        expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('false')
    })

    test('응답에 수가 없으면 하나를 더한다', async () => {
        createComment.mockResolvedValue({ success: true, data: { commentId: 2 } })
        renderSection({ session: SESSION })
        write('새 댓글')
        await press('등록')

        await waitFor(() => expect(readHeadCount()).toBe('2개'))
    })

    test('실패하면 쓴 글과 비밀 여부를 남기고 이유를 알린다', async () => {
        createComment.mockResolvedValueOnce(createActionFailure(new ApiError('UNAUTHORIZED')))
        createComment.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        renderSection({ session: SESSION })
        write('새 댓글')
        await act(async () => fireEvent.click(screen.getByRole('checkbox')))
        await press('등록')
        await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
        await press('등록')
        await waitFor(() => expect(showError).toHaveBeenCalledTimes(2))

        expect(showError.mock.calls).toEqual([
            ['로그인이 풀렸습니다. 다시 로그인해 주세요'],
            ['서버에 연결하지 못했습니다. 네트워크를 확인해 주세요'],
        ])
        expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('새 댓글')
        expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('true')
        expect(readHeadCount()).toBe('1개')
    })
})

describe('로그인 안내', () => {
    const getLink = () => screen.getByRole('link', { name: 'GitHub로 계속하기' })

    test('누르면 GitHub 로그인을 시작하고 그 글의 댓글로 돌아온다', async () => {
        renderSection({ session: null })
        const loginPath = '/login?next=%2Farticle%2F7%23comments'
        expect(getLink().getAttribute('href')).toBe(loginPath)

        await act(async () => fireEvent.click(getLink()))
        const { origin } = window.location
        expect(requestSocial.mock.calls.map(([request]) => request)).toEqual([
            { provider: 'github', callbackURL: `${origin}/article/7#comments`, errorCallbackURL: `${origin}${loginPath}` },
        ])
    })

    test('보조 키를 누르면 링크로 동작하고 시작하지 못하면 알린다', async () => {
        requestSocial.mockResolvedValueOnce({ data: null, error: { status: 500 } })
        renderSection({ session: null })
        const isLinkFollowed = fireEvent.click(getLink(), { metaKey: true })
        expect(isLinkFollowed).toBe(true)
        expect(requestSocial).not.toHaveBeenCalled()

        await act(async () => fireEvent.click(getLink()))
        await waitFor(() => expect(showError.mock.calls).toEqual([['GitHub 로그인을 시작하지 못했습니다. 잠시 뒤 다시 시도해 주세요']]))
    })

    test('잠시 막혔으면 이유를 알린다', async () => {
        requestSocial.mockResolvedValueOnce({ data: null, error: { status: 429 } })
        renderSection({ session: null })
        await act(async () => fireEvent.click(getLink()))

        await waitFor(() => expect(showError.mock.calls).toEqual([['요청이 많습니다. 잠시 뒤 다시 시도하세요.']]))
    })
})
