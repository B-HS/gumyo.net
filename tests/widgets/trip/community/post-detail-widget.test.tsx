import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { CommentView, PostDetailView } from '@entities/trip/community/community.type'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import type { ContentViewer } from '@shared/lib/content-permission'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const createAction = () => mock<(...input: unknown[]) => Promise<ActionResult<unknown>>>()

const deletePostAction = createAction()
const togglePostLikeAction = createAction()
const [push, refresh] = [mock(), mock()]

mock.module('@entities/trip/community/community.action', () => ({
    updateCommentAction: mock(),
    deletePostAction,
    togglePostLikeAction,
    acceptCommentAction: mock(),
    blockUserAction: mock(),
    createCommentAction: mock(),
    createPostAction: mock(),
    deleteCommentAction: mock(),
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
mock.module('@shared/i18n/navigation', () => ({ ...navigation, useRouter: () => ({ push, refresh }) }))

const { showError } = setUpFakeToast()
const { PostDetailWidget } = await import('@widgets/trip/community/post-detail-widget')

notifyManager.setScheduler(queueMicrotask)

const { community: labels } = ko
const originalFetch = globalThis.fetch
const CREATED_AT = '2026-09-10T04:05:00.000Z'
const POST: PostDetailView = {
    id: 'post-1',
    boardKey: 'qna',
    boardKind: 'qna',
    title: '간사이 공항 환승 시간',
    excerpt: '환승에 몇 시간이 필요할까요?',
    author: { id: 'author', name: '현석', username: 'hyunseok', image: null },
    tripId: null,
    viewCount: 12,
    likeCount: 3,
    commentCount: 5,
    hasAcceptedComment: false,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    board: { key: 'qna', name: '질문게시판', kind: 'qna' },
    trip: null,
}

const createComment = (id: string, isDeleted: boolean): CommentView => ({
    id,
    postId: POST.id,
    parentId: null,
    author: POST.author,
    body: isDeleted ? null : id,
    isAccepted: false,
    isDeleted,
    createdAt: CREATED_AT,
})

const renderPost = (viewer: ContentViewer | null, post: Partial<PostDetailView> = {}) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(TRIP_QUERY_KEY.COMMUNITY.COMMENTS(POST.id), [createComment('a', false), createComment('b', true)])
    queryClient.setQueryData(TRIP_QUERY_KEY.COMMUNITY.POST_LIKE(POST.id), { count: 9, liked: false })
    const { container } = render(
        <TooltipProvider>
            <PostDetailWidget post={{ ...POST, ...post }} viewer={viewer} body={<p>본문</p>} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return container
}

const getFacts = (container: HTMLElement) => container.querySelector('[data-slot=post-facts]')?.textContent
const queryMenu = () => screen.queryByRole('button', { name: new RegExp(`^${labels.post.manage}`) })
const openMenu = () => fireEvent.keyDown(screen.getByRole('button', { name: new RegExp(`^${labels.post.manage}`) }), { key: 'Enter' })
const readMenu = () => screen.getAllByRole('menuitem').map(({ textContent }) => textContent)
const confirmDelete = () =>
    act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: labels.post.delete })))

beforeEach(() => {
    ;[push, refresh, deletePostAction, togglePostLikeAction].forEach((fake) => fake.mockReset())
    globalThis.fetch = Object.assign(async () => Response.json(createSuccessBody({ count: 9, liked: false })), {
        preconnect: originalFetch.preconnect,
    })
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

describe('PostDetailWidget', () => {
    test('제목 하나와 조회, 좋아요, 지우지 않은 댓글의 수를 보인다', () => {
        const container = renderPost(null)

        expect(screen.getAllByRole('heading').map(({ textContent }) => textContent)).toEqual([POST.title])
        expect(getFacts(container)).toBe('조회 12좋아요 9댓글 1')
        expect(screen.getByRole('link', { name: labels.post.list }).getAttribute('href')).toBe('/boards/qna')
    })

    test('같은 날 고친 글도 수정됨으로 보이고 시각을 남긴다', () => {
        renderPost(null, { updatedAt: '2026-09-10T06:05:00.000Z' })

        expect(screen.getByText(labels.post.edited).getAttribute('title')).toBe('2026.09.10 15:05')
    })

    test('공개한 여행만 링크로 보인다', () => {
        renderPost(null, { trip: { id: 't', title: '오사카', shareSlug: 'osaka', isPublic: true } })
        expect(screen.getByRole('link', { name: /오사카/ }).getAttribute('href')).toBe('/s/osaka')
    })

    test('비공개 여행은 이름만 보인다', () => {
        renderPost(null, { trip: { id: 't', title: '교토', shareSlug: null, isPublic: false } })

        expect(screen.getByText('교토')).toBeDefined()
        expect(screen.queryByRole('link', { name: /교토/ })).toBeNull()
    })

    test('비로그인의 좋아요는 이 글로 돌아오는 로그인 링크이고 관리 메뉴가 없다', () => {
        renderPost(null)

        expect(screen.getByRole('link', { name: /^좋아요/ }).getAttribute('href')).toBe('/login?next=%2Fboards%2Fqna%2Fpost-1')
        expect(queryMenu()).toBeNull()
    })

    test.each([
        ['글쓴이', { id: 'author' }, [labels.post.delete], true],
        ['다른 사람', { id: 'other' }, [labels.moderation.report, labels.moderation.block], false],
        ['관리자', { id: 'admin', role: 'admin' }, [labels.moderation.report, labels.moderation.block, labels.post.delete], false],
    ])('%s 에게 할 수 있는 일만 보인다', (_, viewer, items, canEdit) => {
        renderPost(viewer)
        expect(screen.queryByRole('link', { name: labels.post.formEditTitle }) !== null).toBe(canEdit)

        openMenu()
        expect(readMenu()).toEqual(items)
    })

    test('좋아요는 바로 바뀌고 실패하면 되돌아온다', async () => {
        const { promise, resolve } = Promise.withResolvers<ActionResult<unknown>>()
        togglePostLikeAction.mockReturnValueOnce(promise)
        const container = renderPost({ id: 'other' })
        const button = screen.getByRole('button', { name: labels.counts.like })
        await act(async () => fireEvent.click(button))
        await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'))
        expect(getFacts(container)).toContain('좋아요 10')
        expect(togglePostLikeAction.mock.calls).toEqual([['post-1', true]])

        await act(async () => resolve(createActionFailure(new ApiError('NOT_FOUND', 'error.postNotFound'))))
        await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('false'))
        expect(showError).toHaveBeenCalledWith(ko.error.postNotFound)
    })

    test('삭제는 확인한 뒤에만 하고, 실패하면 남고 성공하면 게시판으로 간다', async () => {
        deletePostAction
            .mockResolvedValueOnce(createActionFailure(new ApiError('FORBIDDEN')))
            .mockResolvedValueOnce({ success: true, data: { id: 'post-1', boardKey: 'qna' } })
        renderPost({ id: 'author' })
        openMenu()
        fireEvent.click(screen.getByRole('menuitem', { name: labels.post.delete }))
        expect(deletePostAction).not.toHaveBeenCalled()

        await confirmDelete()
        await waitFor(() => expect(showError).toHaveBeenCalled())
        expect(push).not.toHaveBeenCalled()

        await confirmDelete()
        await waitFor(() => expect(push).toHaveBeenCalledWith('/boards/qna'))
        expect(deletePostAction.mock.calls).toEqual([['post-1'], ['post-1']])
    })
})
