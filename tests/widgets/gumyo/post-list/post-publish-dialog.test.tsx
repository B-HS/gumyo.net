import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { AdminPostListItem } from '@entities/post/post-admin.schema'
import { createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { POST } from '@tests/support/post-fixture'
import type { PostPublishChange } from '@widgets/gumyo/post-list/post-publish-dialog.client'

const [setPostPublishedAction, refresh, onOpenChange] = [mock(), mock(), mock()]

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
mock.module('@entities/post/post.action', () => ({ setPostPublishedAction }))
const toast = setUpFakeToast()

const { PostPublishDialog } = await import('@widgets/gumyo/post-list/post-publish-dialog.client')

const openDialog = (change: PostPublishChange, post: Partial<AdminPostListItem> = {}) => {
    render(<PostPublishDialog post={{ ...POST, ...post }} change={change} isOpen onOpenChange={onOpenChange} />, {
        wrapper: createQueryWrapper(new QueryClient()),
    })
    return screen.getByRole('alertdialog').textContent
}

const confirm = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
    ;[setPostPublishedAction, refresh, onOpenChange].forEach((fake) => fake.mockReset())
    setPostPublishedAction.mockResolvedValue({ success: true, data: { postId: POST.postId } })
})

test('작업본이 있는 공개 글을 내리면 합쳐진다고 묻고, 확인한 뒤에만 보낸다', async () => {
    expect(openDialog('takeDown', { hasDraft: true })).toContain('작업본이 글에 합쳐지고 초안이 됩니다.')
    expect(setPostPublishedAction).not.toHaveBeenCalled()

    confirm('내리기')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('글을 내렸습니다.'))
    expect(setPostPublishedAction.mock.calls).toEqual([[POST.postId, false]])
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
})

test('작업본이 없으면 합쳐진다고 적지 않고, 예약은 초안으로 되돌린다', async () => {
    expect(openDialog('unschedule')).not.toContain('작업본')

    confirm('예약 취소')
    await waitFor(() => expect(setPostPublishedAction.mock.calls).toEqual([[POST.postId, false]]))
})

test('공개에 필요한 항목이 빠지면 이름으로 알리고 창을 닫는다', async () => {
    const details = { fields: ['title', 'categoryId'].map((path) => ({ path, reason: 'required' })) }
    setPostPublishedAction.mockResolvedValue(createActionFailure(new ApiError('VALIDATION_ERROR', 'invalid', { details })))
    openDialog('publish')

    confirm('공개')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('공개하려면 채워야 합니다: 제목, 카테고리. blog 에서 편집하세요.'))
    expect(setPostPublishedAction.mock.calls).toEqual([[POST.postId, true]])
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
})

test('이미 없는 글이면 목록을 다시 읽고, 다른 실패는 창을 열어 둔다', async () => {
    setPostPublishedAction.mockResolvedValueOnce(createActionFailure(new ApiError('INTERNAL_ERROR')))
    setPostPublishedAction.mockResolvedValueOnce(createActionFailure(new ApiError('BLOG_POST_NOT_FOUND', 'missing', { status: 404 })))
    openDialog('publish')

    confirm('공개')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('글을 공개하지 못했습니다.'))
    await waitFor(() => expect(screen.getByRole('button', { name: '공개' }).hasAttribute('aria-busy')).toBe(false))
    expect([onOpenChange.mock.calls.length, refresh.mock.calls.length]).toEqual([0, 0])

    confirm('공개')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('이미 없는 항목입니다.'))
    expect(refresh).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
})
