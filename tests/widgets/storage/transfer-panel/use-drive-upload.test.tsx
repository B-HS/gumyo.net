import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import * as driveUploadModule from '@entities/drive/drive.upload'
import { useStorageStore } from '@features/storage/store/storage-store'
import { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'
import koMessages from '@shared/storage/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const USER_ID = 'u1'
const QUOTA = { used: 0, total: 100, remaining: 100, limits: { maxFileBytes: 10, blockedExtensions: ['exe'] } }

const replace = mock()
const uploadDriveFile = mock<typeof driveUploadModule.uploadDriveFile>(async () => ({ assetId: 1 }))

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace }) }))
mock.module('@entities/drive/drive.upload', () => ({ ...driveUploadModule, uploadDriveFile }))
mockNextIntl(koMessages)

const { showSuccess, showError } = setUpFakeToast()
const { useDriveUpload } = await import('@widgets/storage/transfer-panel/use-drive-upload')

const createFile = (name: string, content = 'a') => new File([content], name)
const listStatuses = () => useStorageStore.getState().uploads.map(({ status }) => status)

const renderUpload = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    const keys = [
        QUERY_KEY.DRIVE.QUOTA(USER_ID),
        QUERY_KEY.DRIVE.FOLDER_TREE(USER_ID),
        QUERY_KEY.DRIVE.ASSET_LIST(USER_ID, { folderId: 'root', page: 2 }),
        QUERY_KEY.DRIVE.ASSET_DETAIL(USER_ID, 1),
    ]
    keys.forEach((key) => queryClient.setQueryData(key, QUOTA))
    const isInvalidated = () => keys.map((key) => queryClient.getQueryState(key)?.isInvalidated)
    const { result, unmount } = renderHook(() => useDriveUpload(USER_ID), { wrapper: createQueryWrapper(queryClient) })

    return { upload: result.current, unmount, isInvalidated }
}

beforeEach(() => {
    window.history.replaceState(null, '', '/storage?folder=folder-1')
    stubHub(() => createDataResponse(QUOTA))
    useStorageStore.getState().reset()
    replace.mockClear()
    uploadDriveFile.mockReset()
    uploadDriveFile.mockResolvedValue({ assetId: 1 })
})

afterEach(() => {
    mock.restore()
})

describe('useDriveUpload', () => {
    test('지금 폴더에 올리고, 화면을 떠난 뒤에도 끝나면 목록과 폴더와 용량을 다시 읽는다', async () => {
        const settler = Promise.withResolvers<{ assetId: number }>()
        uploadDriveFile.mockReturnValue(settler.promise)
        const { upload, unmount, isInvalidated } = renderUpload()

        upload([createFile('a.txt')], 'folder-1')
        expect(uploadDriveFile.mock.calls[0]?.[0].folderId).toBe('folder-1')
        expect(listStatuses()).toEqual(['uploading'])

        unmount()
        settler.resolve({ assetId: 1 })
        await waitFor(() => expect(listStatuses()).toEqual(['done']))
        expect(showSuccess.mock.calls).toEqual([['업로드가 완료되었습니다.']])
        expect(isInvalidated()).toEqual([true, true, true, false])
    })

    test('규칙에 어긋난 파일은 이유만 알리고 나머지를 올린다', () => {
        renderUpload().upload([createFile('big.txt', 'a'.repeat(11)), createFile('empty.txt', ''), createFile('run.exe'), createFile('ok.txt')], null)

        expect(showError.mock.calls).toEqual([
            ['파일 크기가 업로드 제한을 초과했습니다.'],
            ['빈 파일은 업로드할 수 없습니다.'],
            ['허용되지 않는 확장자입니다.'],
        ])
        expect(uploadDriveFile.mock.calls.map(([{ file }]) => file.name)).toEqual(['ok.txt'])
    })

    test('실패한 이유를 알리고 용량을 다시 읽는다', async () => {
        uploadDriveFile.mockRejectedValue(new ApiError('DRIVE_DUPLICATE_FILE'))
        const calls = stubHub(() => createDataResponse(QUOTA))

        renderUpload().upload([createFile('a.txt')], null)
        await waitFor(() => expect(listStatuses()).toEqual(['error']))
        expect(showError.mock.calls).toEqual([['이미 업로드된 파일입니다.']])
        expect(calls.map(({ path }) => path)).toEqual(['/api/drive/quota'])
    })

    test('로그인이 풀리면 기다리던 파일을 보내지 않고 로그인 화면을 한 번만 연다', async () => {
        uploadDriveFile.mockRejectedValue(new ApiError('UNAUTHORIZED'))

        renderUpload().upload(
            Array.from({ length: 7 }, (_, index) => createFile(`${index}.txt`)),
            null,
        )
        await waitFor(() => expect(listStatuses()).toEqual(Array.from({ length: 7 }, () => 'error')))
        await Bun.sleep(0)
        expect(uploadDriveFile).toHaveBeenCalledTimes(5)
        expect(replace.mock.calls).toEqual([['/login?next=%2Fstorage%3Ffolder%3Dfolder-1']])
        expect(showError).not.toHaveBeenCalled()
    })

    test('진행률은 100ms 에 한 번만 쓰고 다 보낸 값은 늘 쓴다', () => {
        uploadDriveFile.mockReturnValue(new Promise(() => {}))
        renderUpload().upload([createFile('a.txt')], null)
        const onProgress = uploadDriveFile.mock.calls[0]?.[0].onProgress
        const readProgress = () => useStorageStore.getState().uploads[0]?.progress

        onProgress?.(10)
        onProgress?.(11)
        expect(readProgress()).toBe(10)

        onProgress?.(100)
        expect(readProgress()).toBe(100)
    })
})
