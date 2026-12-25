import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveItem } from '@entities/drive/drive.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace }) }))
mockNextIntl(koMessages)

const { showSuccess, showError } = setUpFakeToast()
const { useRelocateItems } = await import('@widgets/storage/item-actions/use-relocate-items')

const folders: DriveItem[] = Array.from({ length: 81 }, (_, index) => ({ kind: 'folder', data: createDriveFolder({ id: `folder-${index}` }) }))
const files: DriveItem[] = Array.from({ length: 20 }, (_, index) => ({ kind: 'asset', data: createDriveAsset({ id: index + 1 }) }))
const items = [...folders, ...files]

const readIds = ({ body }: HubCall) => {
    const { assetIds, folderIds } = body as { assetIds: number[]; folderIds: string[] }
    return { assetIds, folderIds }
}

const succeed = (call: HubCall) => {
    const { assetIds, folderIds } = readIds(call)
    return createDataResponse({
        done: [...folderIds.map((id) => ({ kind: 'folder', id })), ...assetIds.map((id) => ({ kind: 'asset', id }))],
        failed: [],
    })
}

const relocate = (moved: readonly DriveItem[] = items) => {
    const { result } = renderHook(() => useRelocateItems('u1'), { wrapper: createQueryWrapper(new QueryClient()) })
    return result.current(moved, 'target')
}

beforeEach(() => {
    replace.mockClear()
    useStorageStore.getState().reset()
    useStorageStore.getState().updateFolderView(null, { selectedItems: items })
})

afterEach(() => {
    mock.restore()
})

const readSelected = () => selectFolderView(null)(useStorageStore.getState()).selectedItems

test('101개를 옮기면 100개와 1개로 나눠 보내고 한 번만 알린다', async () => {
    const calls = stubHub(succeed)

    expect(await relocate()).toBe(true)
    expect(calls.map(readIds).map(({ assetIds, folderIds }) => [folderIds.length, assetIds.length])).toEqual([
        [81, 19],
        [0, 1],
    ])
    expect(calls.every(({ body }) => (body as { targetFolderId: string }).targetFolderId === 'target')).toBe(true)
    expect(showSuccess.mock.calls).toEqual([['이동되었습니다.']])
    expect(readSelected()).toEqual([])
})

test('두 번째 요청이 실패하면 옮기지 못한 1개를 알리고 고른 채로 둔다', async () => {
    const calls = stubHub((call) => (calls.length === 1 ? succeed(call) : createErrorResponse(500, 'INTERNAL_ERROR', 'x')))

    expect(await relocate()).toBe(true)
    expect(showError.mock.calls).toEqual([['101개 중 1개를 옮기지 못했습니다.']])
    expect(readSelected()).toEqual(items.slice(-1))
})

test('요청이 400 으로 거절되면 이름 문구를 쓰지 않고 나머지를 보내지 않는다', async () => {
    const calls = stubHub(() => createErrorResponse(400, 'VALIDATION_ERROR', 'x'))

    expect(await relocate()).toBe(false)
    expect(calls).toHaveLength(1)
    expect(showError.mock.calls).toEqual([['오류가 발생했습니다.']])
})

test('하나도 옮기지 못하면 첫 이유를 알린다', async () => {
    stubHub(() => createDataResponse({ done: [], failed: [{ kind: 'folder', id: 'folder-0', code: 'DRIVE_FOLDER_NAME_DUPLICATE' }] }))

    expect(await relocate(folders.slice(0, 1))).toBe(false)
    expect(showError.mock.calls).toEqual([['같은 이름의 폴더가 이미 있습니다.']])
})

test('로그인이 끝났으면 알리지 않고 로그인으로 보낸다', async () => {
    stubHub(() => createErrorResponse(401, 'UNAUTHORIZED', 'x'))

    expect(await relocate()).toBe(false)
    expect(replace).toHaveBeenCalledTimes(1)
    expect(showError).not.toHaveBeenCalled()
})
