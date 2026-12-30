import { COMMON_ERROR_MESSAGE } from '@shared/api/api-error'

const POST_MISSING_MESSAGE = '이미 삭제되었거나 없는 글입니다'
/** Why a change of a post was refused. */
export const POST_ERROR_MESSAGE = {
    ...COMMON_ERROR_MESSAGE,
    FORBIDDEN: '관리자만 할 수 있는 작업입니다',
    BLOG_POST_NOT_FOUND: POST_MISSING_MESSAGE,
    NOT_FOUND: POST_MISSING_MESSAGE,
    BLOG_POST_CONFLICT: '다른 곳에서 이 글이 바뀌었습니다. 새로고침한 뒤 다시 시도해 주세요',
    VALIDATION_ERROR: '요청 값이 올바르지 않습니다',
} as const
