import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { type sendToUploadServer, toUploadError, type UploadServerResult } from '@entities/upload/send-to-upload-server'
import { BYTES_PER_GIGABYTE, BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const MAX_BYTES = 100 * BYTES_PER_MEGABYTE
const LIMITS = { maxFileBytes: MAX_BYTES, blockedExtensions: ['exe', 'sh'] }
const ABC_SHA_256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
const TICKET = { assetId: 42, s3Key: 'users/u1/key/memo.hwp', uploadToken: 'token' }

const send = mock<typeof sendToUploadServer>(async () => ({ ok: true }))

mock.module('@entities/upload/send-to-upload-server', () => ({ sendToUploadServer: send, toUploadError }))

const { uploadDriveFile, validateBeforeUpload } = await import('@entities/drive/drive.upload')

describe('validateBeforeUpload', () => {
    test('상한과 같은 크기까지 받는다', () => {
        expect(validateBeforeUpload({ name: 'big.zip', size: MAX_BYTES }, LIMITS)).toBeNull()
        expect(validateBeforeUpload({ name: 'big.zip', size: MAX_BYTES + 1 }, LIMITS)).toBe('DRIVE_FILE_TOO_LARGE')
    })

    test('빈 파일은 DRIVE_FILE_EMPTY 다', () => {
        expect(validateBeforeUpload(new File([], 'empty.txt'), LIMITS)).toBe('DRIVE_FILE_EMPTY')
    })

    test.each(['file.exe', 'file.EXE', 'archive.tar.sh'])('hub 가 막은 확장자를 거절한다: %s', (name) => {
        expect(validateBeforeUpload(new File(['x'], name), LIMITS)).toBe('DRIVE_BLOCKED_EXTENSION')
    })

    test.each(['file.txt', 'file.hwp', 'script.sh.txt', 'README', 'exe', 'file.'])('나머지는 통과한다: %s', (name) => {
        expect(validateBeforeUpload(new File(['x'], name), LIMITS)).toBeNull()
    })
})

describe('uploadDriveFile', () => {
    const file = new File(['abc'], 'memo.hwp')

    beforeEach(() => {
        send.mockClear()
    })

    afterEach(() => {
        mock.restore()
        delete process.env.NEXT_PUBLIC_HUB_UPLOAD_URL
    })

    test('파일 정보와 폴더와 SHA-256 해시로 준비하고, 종류를 모르면 application/octet-stream 으로 보낸다', async () => {
        const calls = stubHub(() => createDataResponse({ ...TICKET, uploadStatus: 'preparing' }))

        expect(await uploadDriveFile({ file, folderId: 'folder-1' })).toEqual({ assetId: 42 })
        expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
            {
                method: 'POST',
                path: '/api/drive/assets/prepare',
                body: {
                    originalName: 'memo.hwp',
                    mimeType: 'application/octet-stream',
                    sizeBytes: 3,
                    folderId: 'folder-1',
                    fileHash: ABC_SHA_256,
                },
            },
        ])
    })

    test.each([
        { name: '1GB 까지는 해시를 보낸다', size: BYTES_PER_GIGABYTE, fileHash: ABC_SHA_256, reads: 1 },
        { name: '1GB 를 넘으면 읽지 않고 해시를 비운다', size: BYTES_PER_GIGABYTE + 1, fileHash: '', reads: 0 },
    ])('$name', async ({ size, fileHash, reads }) => {
        const large = Object.defineProperty(new File(['abc'], 'movie.mp4'), 'size', { value: size })
        const read = spyOn(large, 'arrayBuffer')
        const calls = stubHub(() => createDataResponse(TICKET))

        await uploadDriveFile({ file: large, folderId: null })
        expect(calls[0]?.body).toMatchObject({ sizeBytes: size, fileHash })
        expect(read).toHaveBeenCalledTimes(reads)
    })

    test('폴더처럼 읽을 수 없는 것은 준비하지 않고 DRIVE_FILE_UNREADABLE 을 던진다', async () => {
        const folder = new File(['abc'], 'folder')
        spyOn(folder, 'arrayBuffer').mockRejectedValue(new DOMException('', 'NotReadableError'))
        const calls = stubHub(() => createDataResponse(TICKET))

        await expect(uploadDriveFile({ file: folder, folderId: null })).rejects.toMatchObject({ name: 'ApiError', code: 'DRIVE_FILE_UNREADABLE' })
        expect(calls).toEqual([])
    })

    test('종류를 아는 파일은 그 종류를 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(TICKET))

        await uploadDriveFile({ file: new File(['abc'], 'photo.png', { type: 'image/png' }), folderId: null })
        expect(calls[0]?.body).toMatchObject({ mimeType: 'image/png', folderId: null })
    })

    test('준비 응답의 값과 파일을 업로드 서버로 보내고 진행률을 넘긴다', async () => {
        process.env.NEXT_PUBLIC_HUB_UPLOAD_URL = 'https://upload.test/'
        stubHub(() => createDataResponse(TICKET))
        const onProgress = mock()

        await uploadDriveFile({ file, folderId: null, onProgress })
        expect(send.mock.calls).toEqual([[{ uploadUrl: 'https://upload.test/upload', ticket: TICKET, file, onProgress }]])
    })

    test('같은 파일이 있으면 보내지 않고 hub 의 코드를 던진다', async () => {
        stubHub(() => createErrorResponse(409, 'DRIVE_DUPLICATE_FILE', '동일한 파일이 이미 존재합니다'))

        await expect(uploadDriveFile({ file, folderId: null })).rejects.toMatchObject({ code: 'DRIVE_DUPLICATE_FILE' })
        expect(send).not.toHaveBeenCalled()
    })

    test.each<[Exclude<UploadServerResult, { ok: true }>, { code: string; message: string; status: number }]>([
        [
            { ok: false, reason: 'rejected', status: 413, message: 'File too large' },
            { code: 'UPLOAD_FAILED', message: 'File too large', status: 413 },
        ],
        [
            { ok: false, reason: 'rejected', status: 401 },
            { code: 'UPLOAD_FAILED', message: 'UPLOAD_FAILED', status: 401 },
        ],
        [
            { ok: false, reason: 'rejected', status: 413, code: 'DRIVE_QUOTA_EXCEEDED', message: 'Quota exceeded' },
            { code: 'DRIVE_QUOTA_EXCEEDED', message: 'Quota exceeded', status: 413 },
        ],
        [
            { ok: false, reason: 'network' },
            { code: 'NETWORK', message: 'NETWORK', status: 0 },
        ],
        [
            { ok: false, reason: 'invalidResponse' },
            { code: 'INVALID_RESPONSE', message: 'INVALID_RESPONSE', status: 500 },
        ],
    ])('업로드 서버의 실패를 공통 오류로 바꾼다: %p', async (result, error) => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        stubHub(() => createDataResponse(TICKET))
        send.mockResolvedValueOnce(result)

        await expect(uploadDriveFile({ file, folderId: null })).rejects.toMatchObject({ name: 'ApiError', ...error })
        expect(consoleError).toHaveBeenCalledTimes(result.reason === 'rejected' ? 1 : 0)
    })
})
