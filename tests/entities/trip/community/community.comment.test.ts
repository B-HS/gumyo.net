import { expect, test } from 'bun:test'
import { createCommentThreads } from '@entities/trip/community/community.comment'
import type { CommentView } from '@entities/trip/community/community.type'

const createComment = (id: string, parentId: string | null): CommentView => ({
    id,
    postId: 'post-1',
    parentId,
    author: { id: 'user-1', name: '현석', username: 'hyunseok', image: null },
    body: `본문 ${id}`,
    isAccepted: false,
    isDeleted: false,
    createdAt: '2026-09-11T00:00:00.000Z',
})

test('답글을 맨 위 댓글 아래에 받은 순서대로 넣고, 맨 위 댓글이 목록에 없는 답글은 뺀다', () => {
    const comments = [
        createComment('c2', null),
        createComment('c1', null),
        createComment('r1', 'c1'),
        createComment('r2', 'c1'),
        createComment('r3', 'c0'),
    ]

    expect(createCommentThreads(comments).map(({ id, replies }) => [id, replies.map((reply) => reply.id)])).toEqual([
        ['c2', []],
        ['c1', ['r1', 'r2']],
    ])
})
