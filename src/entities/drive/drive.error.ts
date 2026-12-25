import { getServerMessage, isApiError } from '@shared/api/api-error'

const UNKNOWN_ERROR_KEY = 'errorUnknown'

/** Message keys of the failures that have their own sentence, by failure code. `validateBeforeUpload` returns codes from this list too. */
export const DRIVE_ERROR_MESSAGE_KEY = {
    DRIVE_FILE_TOO_LARGE: 'errorFileTooLarge',
    DRIVE_FILE_EMPTY: 'errorFileEmpty',
    DRIVE_BLOCKED_EXTENSION: 'errorBlockedExtension',
    DRIVE_QUOTA_EXCEEDED: 'errorQuotaExceeded',
    DRIVE_DUPLICATE_FILE: 'errorDuplicateFile',
    DRIVE_FOLDER_NAME_DUPLICATE: 'errorFolderNameDuplicate',
    DRIVE_FOLDER_CIRCULAR_REF: 'errorCircularRef',
    DRIVE_ASSET_NOT_FOUND: 'errorAssetNotFound',
    DRIVE_FOLDER_NOT_FOUND: 'errorFolderNotFound',
    DRIVE_INVALID_MIME_TYPE: 'errorInvalidMimeType',
    DRIVE_ALL_TIERS_FAILED: 'errorAllTiersFailed',
    DRIVE_UPLOAD_EVENT_FAILED: 'errorUploadEventFailed',
    UNAUTHORIZED: 'errorUnauthorized',
    NETWORK: 'errorNetwork',
    INTERNAL_ERROR: UNKNOWN_ERROR_KEY,
    INVALID_RESPONSE: UNKNOWN_ERROR_KEY,
} as const

export type DriveErrorMessageKey = (typeof DRIVE_ERROR_MESSAGE_KEY)[keyof typeof DRIVE_ERROR_MESSAGE_KEY]

const KEY_BY_CODE = new Map<string, DriveErrorMessageKey>(Object.entries(DRIVE_ERROR_MESSAGE_KEY))

/**
 * Turns a failed drive request into a sentence. A code without its own sentence shows the text sent by the server.
 * @param getMessage - returns the sentence of the site for a message key
 */
export const getDriveErrorMessage = (error: unknown, getMessage: (key: DriveErrorMessageKey) => string) => {
    if (!isApiError(error)) return getMessage(UNKNOWN_ERROR_KEY)

    const key = KEY_BY_CODE.get(error.code)
    if (key !== undefined) return getMessage(key)

    return getServerMessage(error) ?? getMessage(UNKNOWN_ERROR_KEY)
}

export const isUnauthorizedError = (error: unknown) => isApiError(error) && error.code === 'UNAUTHORIZED'
