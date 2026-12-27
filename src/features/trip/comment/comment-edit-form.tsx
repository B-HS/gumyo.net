'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { CommentForm, type CommentFormProps } from '@features/comment/comment-form'
import { getCommentFormLabels } from '@features/trip/comment/get-comment-form-labels'
import { COMMENT_BODY_MAX_LENGTH } from '@shared/trip/constants/community'

export type CommentEditFormProps = Pick<CommentFormProps, 'onSubmit'> & { commentId: string; body: string; onCancel: () => void }

/** Takes the place of the text of a comment while its author changes it. */
export const CommentEditForm: FC<CommentEditFormProps> = ({ commentId, body, onSubmit, onCancel }) => {
    const t = useTranslations()

    return (
        <CommentForm
            id={`comment-edit-${commentId}`}
            isAutoFocused
            defaultValue={body}
            maxLength={COMMENT_BODY_MAX_LENGTH}
            className='min-h-0 p-0'
            labels={{
                ...getCommentFormLabels(t),
                field: t('community.comments.editTitle'),
                submit: t('community.comments.editSubmit'),
                submitting: t('community.comments.editSubmitting'),
                cancel: t('community.comments.cancel'),
            }}
            onSubmit={onSubmit}
            onCancel={onCancel}
        />
    )
}
