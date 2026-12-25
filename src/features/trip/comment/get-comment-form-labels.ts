import type { useTranslations } from 'next-intl'
import type { CommentFormLabels } from '@features/comment/comment-form'
import { COMMENT_BODY_MAX_LENGTH } from '@shared/trip/constants/community'

export const getCommentFormLabels = (t: ReturnType<typeof useTranslations<never>>) =>
    ({
        field: t('community.comments.title'),
        placeholder: t('community.comments.placeholder'),
        submit: t('community.comments.submit'),
        submitting: t('community.comments.submitting'),
        required: t('validation.commentRequired'),
        tooLong: t('community.comments.tooLong', { max: COMMENT_BODY_MAX_LENGTH }),
        count: '',
    }) satisfies CommentFormLabels
