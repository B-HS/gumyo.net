'use client'

import { type FC, useState } from 'react'
import { createCommentThreads } from '@entities/trip/community/community.comment'
import type { CommentView } from '@entities/trip/community/community.type'
import { CommentReplies, type CommentRepliesProps } from '@features/trip/comment/comment-replies'

export type CommentListProps = Omit<CommentRepliesProps, 'thread' | 'isFormOpen' | 'onFormOpenChange'> & { comments: CommentView[] }

/**
 * List items for `CommentSection`, in the order of `comments`. Only one reply form is open at a time.
 */
export const CommentList: FC<CommentListProps> = ({ comments, ...threadProps }) => {
    const [replyTargetId, setReplyTargetId] = useState<string | null>(null)

    return createCommentThreads(comments).map((thread) => (
        <CommentReplies
            key={thread.id}
            {...threadProps}
            thread={thread}
            isFormOpen={replyTargetId === thread.id}
            onFormOpenChange={(isOpen) => setReplyTargetId(isOpen ? thread.id : null)}
        />
    ))
}
