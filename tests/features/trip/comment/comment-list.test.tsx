import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { CommentView } from '@entities/trip/community/community.type'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { CommentList } = await import('@features/trip/comment/comment-list')

const { comments: labels, counts, moderation } = ko.community
const POST = { authorId: 'asker', boardKind: 'qna' } as const

const createComment = (id: string, authorId: string, values: Partial<CommentView> = {}): CommentView => ({
    id,
    postId: 'post-1',
    parentId: null,
    author: { id: authorId, name: authorId, username: authorId, image: null },
    body: `${id} 본문`,
    isAccepted: false,
    isDeleted: false,
    createdAt: '2026-09-10T05:00:00.000Z',
    ...values,
})

const COMMENTS = [createComment('answer', 'helper'), createComment('reply', 'asker', { parentId: 'answer' })]

const renderList = (props: Partial<ComponentProps<typeof CommentList>> = {}) => {
    const onAction = mock()
    const onReply = mock<(parentId: string, body: string) => Promise<boolean>>(async () => true)
    const onEdit = mock<(commentId: string, body: string) => Promise<boolean>>(async () => true)
    render(
        <ul>
            <CommentList comments={COMMENTS} post={POST} viewer={null} onAction={onAction} onReply={onReply} onEdit={onEdit} {...props} />
        </ul>,
    )
    return { onAction, onEdit, onReply }
}

const getButtonNames = () => screen.queryAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent)
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const openMenu = (authorName: string) =>
    act(async () => fireEvent.keyDown(screen.getByRole('button', { name: `${labels.manage}: ${authorName}` }), { key: 'Enter' }))
const getMenuItems = () => screen.getAllByRole('menuitem').map(({ textContent }) => textContent)

describe('CommentList', () => {
    test('답글은 부모 댓글 아래의 목록에 둔다', () => {
        renderList()
        const replies = screen.getByRole('list', { name: `${labels.reply}: helper` })

        expect(within(replies).getByText('reply 본문')).toBeDefined()
        expect(within(replies).queryByText('answer 본문')).toBeNull()
        expect(screen.getByRole('link', { name: 'helper' }).getAttribute('href')).toBe('/u/helper')
    })

    test('로그인하지 않으면 아무 동작도 없다', () => {
        renderList()

        expect(getButtonNames()).toEqual([])
    })

    test('질문한 사람은 남의 답변만 채택하고, 답글은 맨 위 댓글에만 단다', async () => {
        const { onAction } = renderList({ viewer: { id: 'asker' } })
        expect(getButtonNames()).toEqual([`${labels.manage}: helper`, labels.reply, labels.accept, labels.editTitle, labels.deleteTitle])

        await press(labels.accept)
        await press(labels.deleteTitle)
        expect(onAction.mock.calls.map(([kind, { id }]) => [kind, id])).toEqual([
            ['accept', 'answer'],
            ['delete', 'reply'],
        ])
    })

    test('쓴 사람은 자리에서 고치고, 바꾼 것이 없으면 보내지 않는다', async () => {
        const { onEdit } = renderList({ viewer: { id: 'asker' } })
        const type = (value: string) =>
            act(async () => fireEvent.change(screen.getByRole('textbox', { name: labels.editTitle }), { target: { value } }))
        await press(labels.editTitle)
        expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: labels.editTitle }).value).toBe('reply 본문')
        expect(screen.queryByRole('button', { name: labels.deleteTitle })).toBeNull()

        await press(common.save)
        await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
        expect(onEdit).not.toHaveBeenCalled()

        await press(labels.editTitle)
        await type(' 고친 답글 ')
        await press(common.save)
        await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
        expect(onEdit.mock.calls).toEqual([['reply', '고친 답글']])
    })

    test('저장하지 못하면 고치던 글이 남고, 취소하면 원래 글로 돌아간다', async () => {
        renderList({ viewer: { id: 'asker' }, onEdit: async () => false })
        await press(labels.editTitle)
        await act(async () => fireEvent.change(screen.getByRole('textbox'), { target: { value: '고친 답글' } }))
        await press(common.save)
        expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('고친 답글')

        await press(labels.cancel)
        expect(screen.getByText('reply 본문')).toBeDefined()
    })

    test('고친 댓글에는 고친 때를 함께 보인다', () => {
        renderList({ comments: [createComment('old', 'helper'), createComment('new', 'helper', { editedAt: '2026-09-11T05:00:00.000Z' })] })

        expect(screen.getAllByText(ko.community.post.edited).map((time) => time.getAttribute('dateTime') ?? time.getAttribute('datetime'))).toEqual([
            '2026-09-11T14:00:00+09:00',
        ])
    })

    test('다른 사람은 채택할 수 없고, 남의 댓글에는 신고와 차단만 있다', async () => {
        renderList({ viewer: { id: 'visitor' } })
        expect(screen.queryByRole('button', { name: labels.accept })).toBeNull()
        expect(screen.queryByRole('button', { name: labels.deleteTitle })).toBeNull()

        await openMenu('helper')
        expect(getMenuItems()).toEqual([moderation.report, labels.block])
    })

    test('관리자는 남의 댓글도 삭제할 수 있다', async () => {
        const { onAction } = renderList({ viewer: { id: 'boss', role: 'admin' } })
        await openMenu('helper')
        expect(getMenuItems()).toEqual([moderation.report, labels.block, labels.delete])

        fireEvent.click(screen.getByRole('menuitem', { name: labels.delete }))
        expect(onAction.mock.calls).toEqual([['delete', expect.objectContaining({ id: 'answer' })]])
    })

    test('질문 게시판이 아니면 채택이 없다', () => {
        renderList({ viewer: { id: 'asker' }, post: { ...POST, boardKind: 'free' } })

        expect(screen.queryByRole('button', { name: labels.accept })).toBeNull()
    })

    test('채택된 댓글은 배지를 보이고, 지운 댓글은 안내만 보인다', () => {
        renderList({
            viewer: { id: 'asker' },
            comments: [
                createComment('accepted', 'helper', { isAccepted: true }),
                createComment('gone', 'other', { isDeleted: true, body: null }),
                createComment('reply', 'other', { parentId: 'gone' }),
            ],
        })

        expect(screen.getByText(counts.accepted)).toBeDefined()
        expect(screen.getByText(counts.deletedComment)).toBeDefined()
        expect(getButtonNames()).toEqual([`${labels.manage}: helper`, labels.reply, `${labels.manage}: other`])
    })

    test('답글은 저장한 뒤에만 폼을 닫고 초점을 답글 버튼으로 돌린다', async () => {
        const onReply = mock<(parentId: string, body: string) => Promise<boolean>>(async () => true)
        onReply.mockImplementationOnce(async () => false)
        renderList({ viewer: { id: 'visitor' }, onReply })
        await press(labels.reply)
        const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: labels.reply })
        expect(document.activeElement === field).toBe(true)

        fireEvent.change(field, { target: { value: '  고맙습니다  ' } })
        await act(async () => fireEvent.submit(field))
        expect(field.value).toBe('  고맙습니다  ')

        await act(async () => fireEvent.submit(field))
        expect(onReply.mock.calls.at(-1)).toEqual(['answer', '고맙습니다'])
        expect(screen.queryByRole('textbox')).toBeNull()
        await waitFor(() => expect(document.activeElement === screen.getByRole('button', { name: labels.reply })).toBe(true))
    })
})
