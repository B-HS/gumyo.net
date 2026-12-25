'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import type { createCommentThreads } from '@entities/trip/community/community.comment'
import { CommentForm } from '@features/comment/comment-form'
import type { CommentContext } from '@features/trip/comment/comment-context'
import { CommentRow } from '@features/trip/comment/comment-row'
import { getCommentFormLabels } from '@features/trip/comment/get-comment-form-labels'
import { COMMENT_BODY_MAX_LENGTH } from '@shared/trip/constants/community'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type CommentRepliesProps = CommentContext & {
    thread: ReturnType<typeof createCommentThreads>[number]
    isFormOpen: boolean
    onFormOpenChange: (isOpen: boolean) => void
    /** Resolves to whether the reply was saved. */
    onReply: (parentId: string, body: string) => Promise<boolean>
}

/**
 * Top-level comment with its replies. The reply form goes between them, and closing it by keyboard moves the focus back to the button that opened it.
 */
export const CommentReplies: FC<CommentRepliesProps> = ({ thread, isFormOpen, onFormOpenChange, onReply, ...context }) => {
    const replyButtonRef = useRef<HTMLButtonElement>(null)

    const t = useTranslations()
    const formRef = useFocusHandoff(() => () => replyButtonRef.current)
    const { replies, ...comment } = thread
    const isFormShown = isFormOpen && context.viewer !== null && !comment.isDeleted

    const handleSubmit = async (body: string) => {
        const isSaved = await onReply(comment.id, body)
        if (isSaved) onFormOpenChange(false)
        return isSaved
    }

    return (
        <CommentRow
            {...context}
            comment={comment}
            replyButtonRef={replyButtonRef}
            onReplyClick={() => onFormOpenChange(true)}
            thread={
                <>
                    {isFormShown ? (
                        <div ref={formRef}>
                            <CommentForm
                                id={`comment-reply-${comment.id}`}
                                isReply
                                isAutoFocused
                                maxLength={COMMENT_BODY_MAX_LENGTH}
                                labels={{
                                    ...getCommentFormLabels(t),
                                    field: t('community.comments.reply'),
                                    placeholder: t('community.comments.replyPlaceholder'),
                                    cancel: t('community.comments.cancel'),
                                }}
                                onSubmit={handleSubmit}
                                onCancel={() => onFormOpenChange(false)}
                            />
                        </div>
                    ) : null}
                    {replies.length > 0 ? (
                        <ul aria-label={`${t('community.comments.reply')}: ${comment.author.name}`} className='flex flex-col'>
                            {replies.map((reply) => (
                                <CommentRow key={reply.id} {...context} comment={reply} isReply />
                            ))}
                        </ul>
                    ) : null}
                </>
            }
        />
    )
}
