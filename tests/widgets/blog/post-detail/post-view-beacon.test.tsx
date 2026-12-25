import { beforeEach, expect, mock, test } from 'bun:test'
import { StrictMode } from 'react'
import { act, render } from '@testing-library/react'

const reportPostView = mock<(postId: number) => Promise<void>>(async () => undefined)
const postClient = await import('@entities/post/post.client')
mock.module('@entities/post/post.client', () => ({ ...postClient, reportPostView }))

const { PostViewBeacon } = await import('@widgets/blog/post-detail/post-view-beacon.client')

beforeEach(() => reportPostView.mockClear())

test('개발 모드의 두 번 실행과 다시 그리기에서도 글마다 한 번 보낸다', async () => {
    const { rerender } = render(<PostViewBeacon postId={7} />, { wrapper: StrictMode })
    await act(async () => rerender(<PostViewBeacon postId={7} />))
    expect(reportPostView.mock.calls).toEqual([[7]])

    await act(async () => rerender(<PostViewBeacon postId={8} />))
    expect(reportPostView.mock.calls).toEqual([[7], [8]])
})

test('보내지 못해도 화면에 오류를 내지 않는다', async () => {
    reportPostView.mockRejectedValueOnce(new Error('offline'))

    await act(async () => render(<PostViewBeacon postId={7} />))

    expect(reportPostView).toHaveBeenCalledTimes(1)
})
