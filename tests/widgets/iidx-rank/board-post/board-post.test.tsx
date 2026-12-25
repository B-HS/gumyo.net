import { beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Post } from '@entities/iidx-rank/board/board.dto'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const POST: Post = {
    id: '11111111-1111-4111-8111-111111111111',
    kind: 'general',
    title: '글 제목',
    author: { handle: 'writer', name: '글쓴이', avatarUrl: null, isPublic: true },
    commentCount: 0,
    createdAt: '2026-12-25T00:30:00.000Z',
    updatedAt: '2026-12-25T00:30:00.000Z',
    content: {},
    canEdit: true,
    canDelete: true,
}

const [push, removePost, block, readPost, readIdentity] = [mock(), mock(), mock(), mock(), mock()]
const canBlock = mock(() => false)
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ push }) }))
mock.module('@entities/iidx-rank/auth/use-viewer-identity', () => ({ useViewerIdentity: readIdentity }))
mock.module('@entities/iidx-rank/block/use-author-block', () => ({ useAuthorBlock: () => ({ canBlock, block, isBlocking: false }) }))
mock.module('@entities/iidx-rank/board/board.query', () => ({ useBoardPost: readPost, useDeletePost: () => ({ mutateAsync: removePost }) }))

const { BoardPost } = await import('@widgets/iidx-rank/board-post/board-post')

const open = (post: Partial<Post> = {}, viewerId: string | null = 'viewer', isAligned = true) => {
    readPost.mockReturnValue({ data: { ...POST, ...post }, isError: false })
    readIdentity.mockReturnValue({ viewerId, isAligned })
    render(
        <TooltipProvider>
            <BoardPost postId={POST.id} initialUserId={viewerId} comments={<p>댓글 자리</p>}>
                <p>본문 자리</p>
            </BoardPost>
        </TooltipProvider>,
    )
}
const openMenu = () => fireEvent.keyDown(screen.getByRole('button', { name: ko.board.postMenu }), { key: 'Enter' })
const confirm = async (item: string) => {
    openMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: item }))
    await act(async () => fireEvent.click(await screen.findByRole('button', { name: item })))
}

beforeEach(() => {
    ;[push, removePost, block, canBlock].forEach((item) => item.mockReset())
    canBlock.mockReturnValue(false)
})

test('글 제목이 하나뿐인 h1 이고 권한이 있으면 수정과 삭제가 나온다', async () => {
    open({ updatedAt: '2026-12-25T01:30:00.000Z' })

    expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual([POST.title])
    expect(screen.getByRole('link', { name: ko.board.edit }).getAttribute('href')).toBe(`/board/${POST.id}/edit`)
    expect(screen.getByRole('link', { name: POST.author.name }).getAttribute('href')).toBe('/u/writer')
    expect(screen.getByText('2026.12.25 10:30')).toBeTruthy()
    openMenu()
    expect((await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent)).toEqual([ko.board.postDelete])
})

test('할 수 있는 일이 없으면 버튼이 없고 비공개 작성자는 링크가 아니다', () => {
    open({ canEdit: false, canDelete: false, author: { ...POST.author, isPublic: false } }, null)

    expect(screen.queryByRole('button', { name: ko.board.postMenu })).toBeNull()
    expect(screen.queryByRole('link', { name: ko.board.edit })).toBeNull()
    expect(screen.queryByRole('link', { name: POST.author.name })).toBeNull()
    expect(screen.getByText(POST.author.name)).toBeTruthy()
})

test('삭제하지 못하면 창이 남고, 지우면 목록으로 간다', async () => {
    removePost.mockRejectedValueOnce(new Error('실패'))
    open()
    await confirm(ko.board.postDelete)

    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(push).not.toHaveBeenCalled()

    removePost.mockResolvedValueOnce({ id: POST.id })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: ko.board.postDelete })))
    await waitFor(() => expect(push.mock.calls).toEqual([['/board']]))
    expect(removePost.mock.calls).toEqual([[POST.id], [POST.id]])
})

test('차단하지 못하면 창이 남는다', async () => {
    canBlock.mockReturnValue(true)
    block.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    open({ canEdit: false, canDelete: false })
    await confirm(ko.board.block)
    expect(screen.getByRole('alertdialog')).toBeTruthy()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: ko.board.block })))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(block.mock.calls).toEqual([['writer'], ['writer']])
})

test('계정이 바뀌는 동안에는 이전 계정의 글과 댓글을 보이지 않는다', () => {
    open({}, 'viewer', false)

    expect(screen.getByRole('status', { name: ko.board.postLoading })).toBeTruthy()
    expect(screen.queryByText('본문 자리')).toBeNull()
    expect(screen.queryByText('댓글 자리')).toBeNull()
    expect(screen.queryByRole('button', { name: ko.board.postMenu })).toBeNull()
})
