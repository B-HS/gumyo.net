import type { getImageFileIssue } from '@shared/lib/image-file'
import type { MessageKey } from '@shared/trip/lib/message-key'

type ImageFileIssue = NonNullable<ReturnType<typeof getImageFileIssue>>

/** Messages for the check in the browser, before the file is sent. */
export const IMAGE_FILE_ISSUE_MESSAGE = {
    empty: 'validation.uploadEmpty',
    unsupportedType: 'validation.uploadUnsupportedType',
    tooLarge: 'validation.uploadTooLarge',
} as const satisfies Record<ImageFileIssue, MessageKey>
