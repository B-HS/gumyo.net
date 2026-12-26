import { COMMENT_MAX_LENGTH } from '@entities/post-comment/post-comment.schema'
import type { CommentFormProps } from '@features/comment/comment-form'
import { getErrorMessage, RETRY_LATER_ERROR_MESSAGE } from '@shared/api/api-error'
import { formatCount } from '@shared/ui/format-count'

export const COMMENT_SECTION_ID = 'comments'

export const COMMENT_TOAST = {
    CREATED: '댓글이 작성되었습니다',
    UPDATED: '댓글이 수정되었습니다',
    DELETED: '댓글이 삭제되었습니다',
} as const

export const COMMENT_FORM_LABELS = {
    field: '댓글',
    placeholder: '댓글을 입력하세요',
    submit: '등록',
    submitting: '등록 중',
    required: '댓글을 입력하세요',
    tooLong: `댓글은 ${formatCount(COMMENT_MAX_LENGTH)}자까지 쓸 수 있습니다`,
    count: '글자 수',
} as const satisfies CommentFormProps['labels']

export const COMMENT_EDIT_FORM_LABELS = {
    ...COMMENT_FORM_LABELS,
    submit: '수정',
    submitting: '수정 중',
    cancel: '취소',
} as const satisfies CommentFormProps['labels']

const ERROR_FALLBACK = '댓글을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요'
const ERROR_MESSAGE = {
    ...RETRY_LATER_ERROR_MESSAGE,
    UNAUTHORIZED: '로그인이 풀렸습니다. 다시 로그인해 주세요',
    FORBIDDEN: '댓글이 닫힌 글입니다',
    BLOG_POST_NOT_FOUND: '댓글을 쓸 수 없는 글입니다',
    BLOG_COMMENT_NOT_FOUND: '이미 삭제되었거나 고칠 수 없는 댓글입니다',
    VALIDATION_ERROR: `댓글은 1자 이상 ${formatCount(COMMENT_MAX_LENGTH)}자 이하로 써 주세요`,
    INTERNAL_ERROR: ERROR_FALLBACK,
    NETWORK: '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요',
} as const

export const toCommentErrorMessage = (error: Error) => getErrorMessage(error, ERROR_MESSAGE, ERROR_FALLBACK)
