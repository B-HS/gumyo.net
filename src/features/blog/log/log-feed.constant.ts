import { MESSAGE_BODY_MAX_LENGTH } from '@entities/blog-message/blog-message.schema'
import { type ErrorMessageByCode, RETRY_LATER_ERROR_MESSAGE } from '@shared/api/api-error'

export const LOG_COUNT_UNIT = '개'

export const LOG_TOAST = {
    PUBLISHED: '메시지가 생성되었습니다',
    DELETED: '메시지가 삭제되었습니다',
    UPLOADED: (count: number) => `${count}개의 이미지가 업로드되었습니다`,
} as const

export const LOG_EMPTY_DESCRIPTION = {
    WRITER: '위 입력창에서 첫 로그를 남겨 보세요.',
    READER: '로그가 올라오면 이곳에 시간순으로 쌓입니다.',
} as const

export const LOG_END_LABEL = { FULL: '처음 로그까지 모두 봤습니다', COMPACT: '첫 로그' } as const

export const LOG_BODY_TOO_LONG_MESSAGE = `본문은 ${MESSAGE_BODY_MAX_LENGTH}자까지 쓸 수 있습니다`

export const LOG_PUBLISH_ERROR_FALLBACK = '메시지 생성에 실패했습니다'
export const LOG_DELETE_ERROR_FALLBACK = '메시지 삭제에 실패했습니다'

export const LOG_RESEND_ERROR_CODE = { ALREADY_PUBLISHED: 'LOG_ALREADY_PUBLISHED', CHECK_FAILED: 'LOG_CHECK_FAILED' } as const

const LOG_COMMON_ERROR_MESSAGE = {
    ...RETRY_LATER_ERROR_MESSAGE,
    UNAUTHORIZED: '로그인이 풀렸습니다. 다시 로그인해 주세요',
    FORBIDDEN: '로그를 관리할 권한이 없습니다',
    NETWORK: '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요',
} as const

export const LOG_PUBLISH_ERROR_MESSAGE = {
    ...LOG_COMMON_ERROR_MESSAGE,
    VALIDATION_ERROR: `본문은 1자 이상 ${MESSAGE_BODY_MAX_LENGTH}자 이하로 써 주세요`,
    [LOG_RESEND_ERROR_CODE.ALREADY_PUBLISHED]: '고치기 전의 로그가 이미 게시되었습니다. 고친 글도 올리려면 다시 게시해 주세요',
    [LOG_RESEND_ERROR_CODE.CHECK_FAILED]: '앞서 보낸 로그가 게시되었는지 확인하지 못해 보내지 않았습니다. 잠시 뒤 다시 시도해 주세요',
} as const satisfies ErrorMessageByCode

export const LOG_DELETE_ERROR_MESSAGE = {
    ...LOG_COMMON_ERROR_MESSAGE,
    NOT_FOUND: '이미 삭제된 로그입니다',
} as const satisfies ErrorMessageByCode
