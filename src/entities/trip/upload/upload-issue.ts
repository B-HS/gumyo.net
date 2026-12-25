import type { UploadFailureReason } from '@entities/upload/store-uploaded-image.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import type { getImageFileIssue } from '@shared/lib/image-file'
import type { MessageKey } from '@shared/trip/lib/message-key'

type ImageFileIssue = NonNullable<ReturnType<typeof getImageFileIssue>>
type UploadFailure = { code: string; message: MessageKey; status: number }

/** Messages for the check in the browser, before the file is sent. */
export const IMAGE_FILE_ISSUE_MESSAGE = {
    empty: 'validation.uploadEmpty',
    unsupportedType: 'validation.uploadUnsupportedType',
    tooLarge: 'validation.uploadTooLarge',
} as const satisfies Record<ImageFileIssue, MessageKey>

const createInvalidFile = (message: MessageKey): UploadFailure => ({ code: 'VALIDATION_ERROR', message, status: HTTP_STATUS.BAD_REQUEST })

/** What the upload route answers for each reason to refuse a file. */
export const UPLOAD_FAILURE: Record<UploadFailureReason, UploadFailure> = {
    EMPTY: createInvalidFile(IMAGE_FILE_ISSUE_MESSAGE.empty),
    TOO_LARGE: createInvalidFile(IMAGE_FILE_ISSUE_MESSAGE.tooLarge),
    TOO_MANY_PIXELS: createInvalidFile('validation.uploadTooManyPixels'),
    UNSUPPORTED_TYPE: createInvalidFile(IMAGE_FILE_ISSUE_MESSAGE.unsupportedType),
    CONTENT_MISMATCH: createInvalidFile('validation.uploadContentMismatch'),
    RATE_LIMITED: { code: 'RATE_LIMITED', message: 'error.uploadRateLimited', status: HTTP_STATUS.TOO_MANY_REQUESTS },
    STORAGE_UNAVAILABLE: { code: 'FILE_STORAGE_UNAVAILABLE', message: 'error.fileStorageUnavailable', status: HTTP_STATUS.SERVICE_UNAVAILABLE },
}
