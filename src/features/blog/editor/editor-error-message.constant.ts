import { POST_ERROR_CODE } from '@entities/post/post.schema'

const SERVER_UNAVAILABLE = '서버가 응답하지 않았습니다. 입력한 내용은 그대로 남아 있으니 다시 시도해 주세요.'

export const EDITOR_ERROR_MESSAGE = {
    VALIDATION_ERROR: '서버가 입력을 받지 않았습니다. 제목 · 본문 · 카테고리와 예약 시각을 확인해 주세요.',
    UNAUTHORIZED: '로그인이 풀렸습니다. 입력은 이 브라우저에 백업되어 있으니 다시 로그인한 뒤 시도해 주세요.',
    FORBIDDEN: '이 글을 고칠 권한이 없습니다. 관리자 계정으로 다시 로그인해 주세요.',
    NOT_FOUND: '이 글을 찾을 수 없습니다. 다른 곳에서 삭제되었을 수 있으니 내용을 따로 복사해 두세요.',
    [POST_ERROR_CODE.NOT_FOUND]: '이 글을 찾을 수 없습니다. 다른 곳에서 삭제되었을 수 있으니 내용을 따로 복사해 두세요.',
    BLOG_CATEGORY_NOT_FOUND: '고른 카테고리가 더 이상 없습니다. 설정에서 다른 카테고리를 골라 주세요.',
    [POST_ERROR_CODE.CONFLICT]: '다른 곳에서 이 글이 바뀌었습니다.',
    CONFLICT: '다른 곳에서 이 글이 바뀌었습니다.',
    PAYLOAD_TOO_LARGE: '글이 너무 커서 저장하지 못했습니다. 본문을 줄인 뒤 다시 시도해 주세요.',
    RATE_LIMITED: '요청이 너무 잦습니다. 입력한 내용은 그대로 남아 있으니 잠시 뒤 다시 시도해 주세요.',
    SERVICE_UNAVAILABLE: SERVER_UNAVAILABLE,
    INTERNAL_ERROR: SERVER_UNAVAILABLE,
    INVALID_RESPONSE: SERVER_UNAVAILABLE,
    NETWORK: '서버에 연결하지 못했습니다. 입력한 내용은 그대로 남아 있으니 연결을 확인한 뒤 다시 시도해 주세요.',
} as const satisfies Record<string, string>

export const EDITOR_ERROR_FALLBACK = '요청을 처리하지 못했습니다. 입력한 내용은 그대로 남아 있으니 다시 시도해 주세요.'
