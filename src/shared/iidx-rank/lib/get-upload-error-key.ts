import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'

const UPLOAD_ERROR_KEYS = new Map([
    ['RATE_LIMITED', 'common.uploadRateLimited'],
    ['FILE_STORAGE_UNAVAILABLE', 'common.uploadStorageUnavailable'],
] as const)

/**
 * Picks the message key for an upload that failed for a reason other than the file itself.
 * Every other failure gives `undefined`, so each screen keeps its own sentence.
 * @param error - the value that the upload rejected with
 */
export const getUploadErrorKey = (error: unknown) => {
    const code = getApiErrorCode(error)

    return [...UPLOAD_ERROR_KEYS].find(([errorCode]) => errorCode === code)?.[1]
}
