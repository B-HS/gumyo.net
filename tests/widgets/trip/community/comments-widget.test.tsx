import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { CommentView } from '@entities/trip/community/community.type'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const createAction = () => mock<(...input: unknown[]) => Promise<ActionResult<unknown>>>()

const actions = {
    acceptCommentAction: createAction(),
    blockUserAction: createAction(),
    createCommentAction: createAction(),
    deleteCommentAction: createAction(),
}
const refresh = mock()

mock.module('@entities/trip/community/community.action', () => ({
    updateCommentAction: mock(),
    ...actions,
    createPostAction: mock(),
    deletePostAction: mock(),
    togglePostLikeAction: mock(),
    unblockUserAction: mock(),
    updatePostAction: mock(),
}))
mock.module('@entities/trip/report/report.action', () => ({
    banReportedUserAction: mock(),
    banUserAction: mock(),
    dismissReportAction: mock(),
    hideReportTargetAction: mock(),
    reopenReportAction: mock(),
    restorePostAction: mock(),
    submitReportAction: mock(),
    unbanUserAction: mock(),
}))
mockNextIntl(ko)
const navigation = { ...(await import('@shared/i18n/navigation')) }
mock.module('@shared/i18n/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))

const { showError } = setUpFakeToast()
const { CommentsWidget } = await import('@widgets/trip/community/comments-widget')

notifyManager.setScheduler(queueMicrotask)

const { comments: labels } = ko.community
const originalFetch = globalThis.fetch
const createAuthor = (id: string) => ({ id, name: id, username: id, image: null })
const POST = { id: 'post-1', boardKey: 'qna', boardKind: 'qna', author: createAuthor('asker') } as const

const createComment = (id: string, authorId: string): CommentView => ({
    id,
    postId: POST.id,
    parentId: null,
    author: createAuthor(authorId),
    body: `${id} 본문`,
    isAccepted: false,
    isDeleted: false,
    createdAt: '2026-09-10T05:00:00.000Z',
})

let comments: CommentView[] = []

const respond = mock(async () => Response.json(createSuccessBody(comments)))

const renderWidget = (viewerId: string | null, isPrefetched = true) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    if (isPrefetched) queryClient.setQueryData(TRIP_QUERY_KEY.COMMUNITY.COMMENTS(POST.id), comments)
    render(<CommentsWidget post={POST} viewer={viewerId === null ? null : { id: viewerId }} />, { wrapper: createQueryWrapper(queryClient) })
}

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const confirm = (name: string) => act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name })))

beforeEach(() => {
    comments = [createComment('answer', 'helper')]
    respond.mockReset()
    respond.mockImplementation(async () => Response.json(createSuccessBody(comments)))
    refresh.mockReset()
    globalThis.fetch = Object.assign(async () => respond(), { preconnect: originalFetch.preconnect })
    Object.values(actions).forEach((action) => {
        action.mockReset()
        action.mockImplementation(async () => ({ success: true, data: { id: 'answer' } }))
    })
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

describe('CommentsWidget', () => {
    test('서버가 읽은 목록을 바로 보이고, 비로그인에게는 이 글로 돌아오는 로그인 링크를 보인다', () => {
        renderWidget(null)

        expect(screen.getByText('answer 본문')).toBeDefined()
        expect(respond).not.toHaveBeenCalled()
        expect(screen.queryByRole('textbox')).toBeNull()
        expect(screen.getByRole('link', { name: ko.common.actions.login }).getAttribute('href')).toBe('/login?next=%2Fboards%2Fqna%2Fpost-1')
    })

    test('쓴 댓글은 다시 읽은 목록에 나오고, 실패하면 쓴 글이 남는다', async () => {
        actions.createCommentAction.mockImplementationOnce(async () => createActionFailure(new ApiError('NOT_FOUND', 'error.postNotFound')))
        renderWidget('visitor')
        const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: labels.title })
        fireEvent.change(field, { target: { value: '새 답변' } })
        await press(labels.submit)
        await waitFor(() => expect(showError).toHaveBeenCalledWith(ko.error.postNotFound))
        expect(field.value).toBe('새 답변')

        comments = [createComment('added', 'visitor'), ...comments]
        await press(labels.submit)
        expect(await screen.findByText('added 본문')).toBeDefined()
        expect(actions.createCommentAction.mock.calls.at(-1)).toEqual(['post-1', { parentId: null, body: '새 답변' }])
        expect(field.value).toBe('')
    })

    test('삭제는 확인한 뒤에만 하고, 실패하면 창을 열어 둔다', async () => {
        actions.deleteCommentAction.mockImplementationOnce(async () => createActionFailure(new ApiError('FORBIDDEN')))
        renderWidget('helper')
        await press(labels.deleteTitle)
        expect(actions.deleteCommentAction).not.toHaveBeenCalled()

        await confirm(labels.delete)
        await waitFor(() => expect(showError).toHaveBeenCalled())
        expect(screen.getByRole('alertdialog')).toBeDefined()

        comments = []
        await confirm(labels.delete)
        expect(await screen.findByText(labels.empty)).toBeDefined()
        expect(actions.deleteCommentAction.mock.calls).toEqual([['answer'], ['answer']])
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    })

    test('채택은 확인한 뒤에만 한다', async () => {
        renderWidget('asker')
        await press(labels.accept)
        expect(actions.acceptCommentAction).not.toHaveBeenCalled()

        await confirm(labels.accept)
        await waitFor(() => expect(actions.acceptCommentAction.mock.calls).toEqual([['post-1', 'answer']]))
    })

    test.each([
        ['다른 사람을 차단하면 댓글과 화면을 새로 읽는다', 'helper', 1],
        ['글쓴이를 차단하면 404 가 될 댓글은 읽지 않고 화면만 새로 읽는다', 'asker', 0],
    ])('%s', async (_, authorId, requestCount) => {
        comments = [createComment('answer', authorId)]
        renderWidget('visitor')
        fireEvent.keyDown(screen.getByRole('button', { name: `${labels.manage}: ${authorId}` }), { key: 'Enter' })
        fireEvent.click(screen.getByRole('menuitem', { name: labels.block }))
        await confirm(labels.block)

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(actions.blockUserAction.mock.calls).toEqual([[authorId]])
        expect(respond).toHaveBeenCalledTimes(requestCount)
    })

    test('불러오는 중, 실패, 다시 시도를 나눠 보인다', async () => {
        respond.mockImplementationOnce(async () => new Response(null, { status: 500 }))
        renderWidget(null, false)
        expect(screen.getByRole('status', { name: labels.loading })).toBeDefined()
        expect(await screen.findByText(labels.error)).toBeDefined()
        expect(screen.queryByText(labels.empty)).toBeNull()

        await press(labels.retry)
        expect(await screen.findByText('answer 본문')).toBeDefined()
    })
})
