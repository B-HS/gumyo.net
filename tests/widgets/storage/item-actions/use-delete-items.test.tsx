import { afterEach, beforeEach, expect, jest, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { folderTreeQueryOptions } from '@entities/drive/drive.query'
import type { DriveItem } from '@entities/drive/drive.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace }), useSearchParams: () => new URLSearchParams() }))
mockNextIntl(koMessages)

const { showError } = setUpFakeToast()
const { useDeleteItems } = await import('@widgets/storage/item-actions/use-delete-items')

const CLEAR_DELAY_MS = 2000

const folders = [
    createDriveFolderContent({ id: 'top' }),
    createDriveFolderContent({ id: 'middle', parentId: 'top' }),
    createDriveFolderContent({ id: 'leaf', parentId: 'middle' }),
]
const middle: DriveItem = { kind: 'folder', data: folders[1] }
const createFiles = (length: number, firstId = 1): DriveItem[] =>
    Array.from({ length }, (_, index) => ({ kind: 'asset', data: createDriveAsset({ id: firstId + index }) }))

const readIds = ({ body }: HubCall) => body as { assetIds: number[]; folderIds: string[] }

const succeed = (call: HubCall) => {
    const { assetIds, folderIds } = readIds(call)
    return createDataResponse({
        done: [...folderIds.map((id) => ({ kind: 'folder', id })), ...assetIds.map((id) => ({ kind: 'asset', id }))],
        failed: [],
    })
}

const renderDelete = () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(folderTreeQueryOptions('u1').queryKey, folders)
    return renderHook(() => useDeleteItems('u1'), { wrapper: createQueryWrapper(queryClient) }).result.current
}

const readProgress = () => useStorageStore.getState().deleteProgress

beforeEach(() => {
    replace.mockClear()
    useStorageStore.getState().reset()
    window.history.replaceState(null, '', '/storage')
})

afterEach(() => {
    jest.useRealTimers()
    mock.restore()
    window.history.replaceState(null, '', '/')
})

test('폴더를 먼저, 열 개씩 차례로 지우고 고른 것에서 뺀다', async () => {
    const calls = stubHub(succeed)
    const items = [...createFiles(12), middle]
    useStorageStore.getState().updateFolderView(null, { selectedItems: items })

    await renderDelete()(items)

    expect(calls.map(readIds).map(({ assetIds, folderIds }) => [folderIds.length, assetIds.length])).toEqual([
        [1, 9],
        [0, 3],
    ])
    expect(selectFolderView(null)(useStorageStore.getState()).selectedItems).toEqual([])
    expect(readProgress()).toMatchObject({ current: 13, total: 13, failed: 0 })
})

test('열어 둔 폴더의 상위를 지우면 남은 상위 폴더로 옮긴다', async () => {
    stubHub(succeed)
    window.history.replaceState(null, '', '/storage?folder=leaf')

    await renderDelete()([middle])

    expect(window.location.search).toBe('?folder=top')
})

test('트리에서 고른 파일의 상위 폴더를 지우면 그 파일의 선택과 상세를 비운다', async () => {
    stubHub(succeed)
    const inside: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1, folderId: 'leaf' }) }
    const outside: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 2, folderId: 'top' }) }
    useStorageStore.getState().setFolderExpanded('leaf', true)
    useStorageStore.getState().updateFolderView(null, { selectedItems: [inside, outside], detailItem: inside })

    await renderDelete()([middle])

    expect(selectFolderView(null)(useStorageStore.getState())).toMatchObject({ selectedItems: [outside], detailItem: null })
    expect(useStorageStore.getState().expandedFolderIds).toEqual([])
})

test('폴더를 지우지 못하면 그 안에 있는 파일의 선택과 상세를 남긴다', async () => {
    stubHub(() => createDataResponse({ done: [], failed: [{ kind: 'folder', id: 'middle', code: 'INTERNAL_ERROR' }] }))
    const inside: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1, folderId: 'leaf' }) }
    useStorageStore.getState().updateFolderView(null, { selectedItems: [inside], detailItem: inside })

    await renderDelete()([middle])

    expect(selectFolderView(null)(useStorageStore.getState())).toMatchObject({ selectedItems: [inside], detailItem: inside })
})

test('지우지 못한 폴더에는 그대로 머물고 실패한 수를 알린다', async () => {
    stubHub(() => createDataResponse({ done: [], failed: [{ kind: 'folder', id: 'middle', code: 'INTERNAL_ERROR' }] }))
    window.history.replaceState(null, '', '/storage?folder=middle')

    await renderDelete()([middle])

    expect(window.location.search).toBe('?folder=middle')
    expect(showError.mock.calls).toEqual([['1개 중 1개 삭제에 실패했습니다.']])
})

test('요청이 실패하면 멈추고 보내지 않은 것까지 실패로 센다', async () => {
    const calls = stubHub((call) => (calls.length === 1 ? succeed(call) : createErrorResponse(500, 'INTERNAL_ERROR', 'x')))

    await renderDelete()(createFiles(25))

    expect(calls).toHaveLength(2)
    expect(readProgress()).toMatchObject({ current: 25, total: 25, failed: 15 })
    expect(showError.mock.calls).toEqual([['25개 중 15개 삭제에 실패했습니다.']])
})

test('로그인이 끝났으면 진행을 지우고 로그인으로 보낸다', async () => {
    stubHub(() => createErrorResponse(401, 'UNAUTHORIZED', 'x'))

    await renderDelete()(createFiles(1))

    expect(replace).toHaveBeenCalledTimes(1)
    expect(readProgress()).toBeNull()
    expect(showError).not.toHaveBeenCalled()
})

test('겹쳐 시작한 삭제는 앞의 삭제가 끝난 뒤에 보낸다', async () => {
    const gate = Promise.withResolvers<void>()
    const calls = stubHub(async (call) => {
        if (calls.length === 1) await gate.promise
        return succeed(call)
    })
    const deleteItems = renderDelete()

    const first = deleteItems(createFiles(1))
    const second = deleteItems(createFiles(2, 10))
    await Bun.sleep(5)
    expect(calls.map(readIds).map(({ assetIds }) => assetIds)).toEqual([[1]])
    expect(readProgress()).toMatchObject({ total: 1 })

    gate.resolve()
    await Promise.all([first, second])
    expect(calls.map(readIds).map(({ assetIds }) => assetIds)).toEqual([[1], [10, 11]])
    expect(readProgress()).toMatchObject({ current: 2, total: 2 })
})

test('앞 삭제의 타이머가 새 진행을 지우지 않는다', async () => {
    jest.useFakeTimers()
    stubHub(succeed)
    const deleteItems = renderDelete()

    await deleteItems(createFiles(1))
    jest.advanceTimersByTime(CLEAR_DELAY_MS - 500)
    await deleteItems(createFiles(2, 10))
    jest.advanceTimersByTime(500)
    expect(readProgress()).toMatchObject({ total: 2 })

    jest.advanceTimersByTime(CLEAR_DELAY_MS)
    expect(readProgress()).toBeNull()
})
