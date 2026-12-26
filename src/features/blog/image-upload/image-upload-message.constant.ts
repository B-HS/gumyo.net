import { BLOG_IMAGE_ERROR_CODE } from '@entities/blog-image/blog-image.schema'
import { type ErrorMessageByCode, RETRY_LATER_ERROR_MESSAGE } from '@shared/api/api-error'
import type { getImageFileIssue } from '@shared/lib/image-file'

type ImageFileIssue = NonNullable<ReturnType<typeof getImageFileIssue>>

export const IMAGE_FILE_ISSUE_MESSAGE = {
    empty: '빈 파일은 업로드할 수 없습니다',
    unsupportedType: 'JPG, PNG, WebP, GIF 이미지만 업로드 가능합니다',
    tooLarge: '파일 크기는 10MB 이하여야 합니다',
} as const satisfies Record<ImageFileIssue, string>

export const IMAGE_UPLOAD_ERROR_MESSAGE = {
    ...RETRY_LATER_ERROR_MESSAGE,
    UNAUTHORIZED: '로그인이 풀렸습니다. 다시 로그인해 주세요',
    FORBIDDEN: '이미지를 올릴 권한이 없습니다',
    NETWORK: '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요',
    UPLOAD_FAILED: '업로드 서버가 이미지를 받지 않았습니다. 잠시 뒤 다시 시도해 주세요',
    [BLOG_IMAGE_ERROR_CODE.TOO_LARGE]: IMAGE_FILE_ISSUE_MESSAGE.tooLarge,
    [BLOG_IMAGE_ERROR_CODE.INVALID_TYPE]: IMAGE_FILE_ISSUE_MESSAGE.unsupportedType,
} as const satisfies ErrorMessageByCode

export const IMAGE_UPLOAD_ERROR_FALLBACK = '이미지 업로드에 실패했습니다'
