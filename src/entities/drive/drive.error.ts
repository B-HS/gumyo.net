import { isApiError } from '@shared/api/api-error'
import { getRetryWait, type RetryWait } from '@shared/api/retry-wait'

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
    DRIVE_L3_DOWNLOAD_FAILED: 'errorDownloadUnavailable',
    DRIVE_L3_UPLOAD_FAILED: 'errorUploadFailed',
    DRIVE_FILE_UNREADABLE: 'errorFileUnreadable',
    UPLOAD_FAILED: 'errorUploadFailed',
    RATE_LIMIT_EXCEEDED: 'errorRateLimited',
    RATE_LIMITED: 'errorRateLimited',
    SERVICE_UNAVAILABLE: 'errorServiceUnavailable',
    UNAUTHORIZED: 'errorUnauthorized',
    FORBIDDEN: 'errorUnauthorized',
    NETWORK: 'errorNetwork',
    NOT_FOUND: UNKNOWN_ERROR_KEY,
    VALIDATION_ERROR: UNKNOWN_ERROR_KEY,
    INTERNAL_ERROR: UNKNOWN_ERROR_KEY,
    INVALID_RESPONSE: UNKNOWN_ERROR_KEY,
} as const

export type DriveErrorMessageKey =
    (typeof DRIVE_ERROR_MESSAGE_KEY)[keyof typeof DRIVE_ERROR_MESSAGE_KEY] | 'errorNameInvalid' | 'errorPublishTooLarge'

/** Sentences that one request uses instead of the common ones, by failure code. */
export type DriveErrorKeyByCode = Readonly<Record<string, DriveErrorMessageKey>>

const KEY_BY_CODE = new Map<string, DriveErrorMessageKey>(Object.entries(DRIVE_ERROR_MESSAGE_KEY))

/**
 * Turns a failed drive request into a sentence. An unknown code gets the common sentence, and the text of the server, which is in one language only, goes to the console.
 * @param getMessage - returns the sentence of the site for a message key. The wait goes into the sentences about too many requests and a closed service
 * @param keyByCode - sentences of this request, which win over the common ones
 */
export const getDriveErrorMessage = (
    error: unknown,
    getMessage: (key: DriveErrorMessageKey, wait?: RetryWait) => string,
    keyByCode: DriveErrorKeyByCode = {},
) => {
    if (!isApiError(error)) return getMessage(UNKNOWN_ERROR_KEY)

    const key = new Map(Object.entries(keyByCode)).get(error.code) ?? KEY_BY_CODE.get(error.code)
    if (key !== undefined) return getMessage(key, getRetryWait(error.details))

    console.error(`[drive] 문구가 없는 오류 ${error.code} (${error.status}): ${error.message}`)
    return getMessage(UNKNOWN_ERROR_KEY)
}

export const isUnauthorizedError = (error: unknown) => isApiError(error) && error.code === 'UNAUTHORIZED'
