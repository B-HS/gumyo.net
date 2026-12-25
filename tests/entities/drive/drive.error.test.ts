import { describe, expect, test } from 'bun:test'
import { DRIVE_ERROR_MESSAGE_KEY, getDriveErrorMessage, isUnauthorizedError } from '@entities/drive/drive.error'
import { ApiError } from '@shared/api/api-error'

const getMessage = (key: string) => `문구:${key}`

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
        UNAUTHORIZED: 'errorUnauthorized',
        NETWORK: 'errorNetwork',
        INTERNAL_ERROR: 'errorUnknown',
        INVALID_RESPONSE: 'errorUnknown',
    } as const

    test('문구를 가진 코드가 빠지거나 바뀌지 않는다', () => {
        expect(DRIVE_ERROR_MESSAGE_KEY).toEqual(expectedKeys)
    })

    test.each(Object.entries(expectedKeys))('%s 는 서버 문구 대신 사이트의 문구를 쓴다', (code, key) => {
        expect(getDriveErrorMessage(new ApiError(code, 'server msg'), getMessage)).toBe(`문구:${key}`)
    })

    test('모르는 코드는 서버가 준 문구를 보인다', () => {
        expect(getDriveErrorMessage(new ApiError('UPLOAD_FAILED', 'File too large', { status: 413 }), getMessage)).toBe('File too large')
    })

    test('문구 없이 온 코드를 그대로 보이지 않는다', () => {
        expect(getDriveErrorMessage(new ApiError('UPLOAD_FAILED', undefined, { status: 502 }), getMessage)).toBe('문구:errorUnknown')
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
