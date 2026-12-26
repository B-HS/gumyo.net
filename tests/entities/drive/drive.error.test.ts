import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { DRIVE_ERROR_MESSAGE_KEY, getDriveErrorMessage, isUnauthorizedError } from '@entities/drive/drive.error'
import { ApiError } from '@shared/api/api-error'

const getMessage = (key: string) => `문구:${key}`

afterEach(() => {
    mock.restore()
})

describe('getDriveErrorMessage', () => {
    const expectedKeys = {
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
        NOT_FOUND: 'errorUnknown',
        VALIDATION_ERROR: 'errorUnknown',
        INTERNAL_ERROR: 'errorUnknown',
        INVALID_RESPONSE: 'errorUnknown',
    } as const

    test('문구를 가진 코드가 빠지거나 바뀌지 않는다', () => {
        expect(DRIVE_ERROR_MESSAGE_KEY).toEqual(expectedKeys)
    })

    test.each(Object.entries(expectedKeys))('%s 는 서버 문구 대신 사이트의 문구를 쓴다', (code, key) => {
        expect(getDriveErrorMessage(new ApiError(code, 'server msg'), getMessage)).toBe(`문구:${key}`)
    })

    test('모르는 코드는 한 언어뿐인 서버의 문장 대신 errorUnknown 을 보이고 원문은 콘솔에 남긴다', () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})

        expect(getDriveErrorMessage(new ApiError('DRIVE_NEW_CODE', '서버의 문장', { status: 409 }), getMessage)).toBe('문구:errorUnknown')
        expect(consoleError.mock.calls).toEqual([['[drive] 문구가 없는 오류 DRIVE_NEW_CODE (409): 서버의 문장']])
    })

    test('요청이 정한 문구가 먼저이고 나머지 코드는 그대로다', () => {
        const keyByCode = { VALIDATION_ERROR: 'errorNameInvalid' } as const

        expect(getDriveErrorMessage(new ApiError('VALIDATION_ERROR'), getMessage, keyByCode)).toBe('문구:errorNameInvalid')
        expect(getDriveErrorMessage(new ApiError('NETWORK'), getMessage, keyByCode)).toBe('문구:errorNetwork')
    })

    test.each([new Error('boom'), {}, null])('ApiError 가 아니면 errorUnknown 이다: %p', (error) => {
        expect(getDriveErrorMessage(error, getMessage)).toBe('문구:errorUnknown')
    })
})

describe('isUnauthorizedError', () => {
    test('로그인 만료만 가린다', () => {
        expect(isUnauthorizedError(new ApiError('UNAUTHORIZED'))).toBe(true)
        expect(isUnauthorizedError(new ApiError('DRIVE_FILE_TOO_LARGE'))).toBe(false)
        expect(isUnauthorizedError(null)).toBe(false)
    })

    test('업로드 서버의 401 은 로그인 만료가 아니다', () => {
        expect(isUnauthorizedError(new ApiError('UPLOAD_FAILED', 'Invalid token', { status: 401 }))).toBe(false)
    })
})
