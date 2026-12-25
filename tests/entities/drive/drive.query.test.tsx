import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, onlineManager, QueryClient, type QueryKey } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { ApiError } from '@shared/api/api-error'
import type { HubRequest } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const {
    assetDetailQueryOptions,
    assetListQueryOptions,
    folderDetailQueryOptions,
    folderListQueryOptions,
    quotaQueryOptions,
    useAssetDetail,
    useAssetList,
    useCreateFolder,
    useDeleteAsset,
    useDeleteFolder,
    useFolderDetail,
    useFolderList,
    useMoveAsset,
    useMoveFolder,
    useQuota,
    useRenameFolder,
    useUpdateAsset,
} = await import('@entities/drive/drive.query')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const USER_ID = 'u1'
const { DRIVE } = QUERY_KEY
const STORED_KEYS = {
    folders: DRIVE.FOLDER_LIST(USER_ID),
    folder: DRIVE.FOLDER_DETAIL(USER_ID, 'folder-1'),
    assets: DRIVE.ASSET_LIST(USER_ID, { folderId: 'root' }),
    asset: DRIVE.ASSET_DETAIL(USER_ID, 42),
    quota: DRIVE.QUOTA(USER_ID),
    otherUser: DRIVE.FOLDER_LIST('u2'),
}

const onUnauthorized = mock()
const context = { userId: USER_ID, getMessage: (key: string) => `문구:${key}`, onUnauthorized }

let queryClient: QueryClient

const render = <Result,>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(queryClient) }).result

const listInvalidated = () =>
    Object.entries(STORED_KEYS).flatMap(([name, queryKey]) => (queryClient.getQueryState(queryKey)?.isInvalidated ? [name] : []))

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    Object.values(STORED_KEYS).forEach((queryKey) => queryClient.setQueryData(queryKey, []))
    onUnauthorized.mockClear()
})

afterEach(() => {
    mock.restore()
    onlineManager.setOnline(true)
})

describe('조회 옵션', () => {
    test('폴더와 파일은 30초 동안 새 값으로 본다', () => {
        const options = [
            folderListQueryOptions(USER_ID),
            folderDetailQueryOptions(USER_ID, 'folder-1'),
            assetListQueryOptions(USER_ID, {}),
            assetDetailQueryOptions(USER_ID, 42),
        ]

        expect(options.map(({ staleTime }) => staleTime)).toEqual([30_000, 30_000, 30_000, 30_000])
    })

    test('키에 사용자와 조건이 들어간다', () => {
        const query = { folderId: 'f1', page: 2, limit: 20 }
        const queryKeys: QueryKey[] = [
            folderListQueryOptions(USER_ID, 'parent-1').queryKey,
            folderListQueryOptions(USER_ID).queryKey,
            folderListQueryOptions('u2').queryKey,
            folderDetailQueryOptions(USER_ID, 'folder-1').queryKey,
            assetListQueryOptions(USER_ID, query).queryKey,
            assetDetailQueryOptions(USER_ID, 42).queryKey,
            quotaQueryOptions(USER_ID).queryKey,
        ]

        expect(queryKeys).toEqual([
            ['drive', USER_ID, 'folders', 'list', 'parent-1'],
            ['drive', USER_ID, 'folders', 'list', 'root'],
            ['drive', 'u2', 'folders', 'list', 'root'],
            ['drive', USER_ID, 'folders', 'detail', 'folder-1'],
            ['drive', USER_ID, 'assets', 'list', query],
            ['drive', USER_ID, 'assets', 'detail', 42],
            ['drive', USER_ID, 'quota'],
        ])
    })
})

describe('조회 hook', () => {
    beforeEach(() => queryClient.clear())

    test('폴더, 파일, 용량을 읽는다', async () => {
        stubHub(({ path }) => {
            if (path.startsWith('/api/drive/folders')) return createDataResponse([createDriveFolder()])
            if (path.startsWith('/api/drive/quota')) return createDataResponse({ used: 1, total: 10, remaining: 9 })
            return Response.json({ success: true, data: [createDriveAsset()], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })
        })
        const result = render(() => ({ folders: useFolderList(USER_ID), assets: useAssetList(USER_ID, { page: 1 }), quota: useQuota(USER_ID) }))

        await waitFor(() => expect(Object.values(result.current).every(({ isSuccess }) => isSuccess)).toBe(true))
        expect(result.current.folders.data?.map(({ id }) => id)).toEqual(['folder-1'])
        expect(result.current.assets.data?.pagination.totalPages).toBe(1)
        expect(result.current.quota.data?.remaining).toBe(9)
    })

    test('요청 함수를 넘기면 그 함수로만 읽는다', async () => {
        const calls = stubHub(() => createDataResponse(null))
        const paths: string[] = []
        const request: HubRequest = async (path) => {
            paths.push(path)
            throw new ApiError('NOT_FOUND')
        }

        await Promise.allSettled([
            queryClient.fetchQuery(folderListQueryOptions(USER_ID, undefined, request)),
            queryClient.fetchQuery(folderDetailQueryOptions(USER_ID, 'folder-1', request)),
            queryClient.fetchQuery(assetListQueryOptions(USER_ID, {}, request)),
            queryClient.fetchQuery(assetDetailQueryOptions(USER_ID, 42, request)),
            queryClient.fetchQuery(quotaQueryOptions(USER_ID, request)),
        ])
        expect(paths).toEqual(['/api/drive/folders', '/api/drive/folders/folder-1', '/api/drive/assets', '/api/drive/assets/42', '/api/drive/quota'])
        expect(calls).toEqual([])
    })

    test('고른 폴더나 파일이 없으면 상세를 읽지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(null))
        const result = render(() => [useFolderDetail(USER_ID, null), useAssetDetail(USER_ID, null), useAssetDetail(USER_ID, 42, false)])

        await act(async () => undefined)
        expect(result.current.map(({ fetchStatus }) => fetchStatus)).toEqual(['idle', 'idle', 'idle'])
        expect(calls).toEqual([])
    })

    test('고르면 그 폴더와 파일의 상세를 읽는다', async () => {
        const calls = stubHub(() => createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', '없다'))
        const result = render(() => [useFolderDetail(USER_ID, 'folder-1'), useAssetDetail(USER_ID, 42)])

        await waitFor(() => expect(result.current.every(({ isError }) => isError)).toBe(true))
        expect(calls.map(({ path }) => path)).toEqual(['/api/drive/folders/folder-1', '/api/drive/assets/42'])
    })
})

describe('변경', () => {
    const renderMutations = () =>
        render(() => ({
            createFolder: useCreateFolder(context),
            renameFolder: useRenameFolder(context),
            moveFolder: useMoveFolder(context),
            deleteFolder: useDeleteFolder(context),
            updateAsset: useUpdateAsset(context),
            moveAsset: useMoveAsset(context),
            deleteAsset: useDeleteAsset(context),
        }))

    type Mutations = ReturnType<typeof renderMutations>['current']

    const FOLDER_KEYS = ['folders', 'folder']
    const ASSET_KEYS = ['assets', 'asset']
    const ALL_KEYS = [...FOLDER_KEYS, ...ASSET_KEYS, 'quota']

    test.each<[string, (mutations: Mutations) => Promise<unknown>, [method: string, path: string, body?: object], string, string[]]>([
        [
            '폴더 만들기',
            ({ createFolder }) => createFolder.mutateAsync({ name: '사진' }),
            ['POST', '/api/drive/folders', { name: '사진' }],
            'folderCreated',
            FOLDER_KEYS,
        ],
        [
            '폴더 이름',
            ({ renameFolder }) => renameFolder.mutateAsync({ folderId: 'folder-1', input: { name: '사진' } }),
            ['PATCH', '/api/drive/folders/folder-1', { name: '사진' }],
            'renameSuccess',
            FOLDER_KEYS,
        ],
        [
            '폴더 이동',
            ({ moveFolder }) => moveFolder.mutateAsync({ folderId: 'folder-1', parentId: null }),
            ['PATCH', '/api/drive/folders/folder-1', { parentId: null }],
            'moveSuccess',
            ALL_KEYS,
        ],
        [
            '폴더 삭제',
            ({ deleteFolder }) => deleteFolder.mutateAsync('folder-1'),
            ['DELETE', '/api/drive/folders/folder-1', undefined],
            'deleteSuccess',
            ALL_KEYS,
        ],
        [
            '파일 이름',
            ({ updateAsset }) => updateAsset.mutateAsync({ assetId: 42, input: { originalName: 'a.jpg' } }),
            ['PATCH', '/api/drive/assets/42', { originalName: 'a.jpg' }],
            'renameSuccess',
            ASSET_KEYS,
        ],
        [
            '파일 공개',
            ({ updateAsset }) => updateAsset.mutateAsync({ assetId: 42, input: { isPublic: true } }),
            ['PATCH', '/api/drive/assets/42', { isPublic: true }],
            'visibilityUpdated',
            ASSET_KEYS,
        ],
        [
            '파일 이동',
            ({ moveAsset }) => moveAsset.mutateAsync({ assetId: 42, folderId: null }),
            ['PATCH', '/api/drive/assets/42', { folderId: null }],
            'moveSuccess',
            ALL_KEYS,
        ],
        [
            '파일 삭제',
            ({ deleteAsset }) => deleteAsset.mutateAsync(42),
            ['DELETE', '/api/drive/assets/42', undefined],
            'deleteSuccess',
            [...ASSET_KEYS, 'quota'],
        ],
    ])('%s: 바뀐 값을 보내고 사이트의 문구로 알리고 바뀐 조회만 다시 읽는다', async (_name, run, sent, messageKey, invalidated) => {
        const calls = stubHub(({ method, path }) =>
            method === 'POST' ? createDataResponse(createDriveFolder()) : createDataResponse({ id: path.includes('/assets/') ? 42 : 'folder-1' }),
        )
        const result = renderMutations()

        await act(() => run(result.current))
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([sent])
        expect(showSuccess.mock.calls).toEqual([[`문구:${messageKey}`]])
        expect(listInvalidated()).toEqual(invalidated)
    })

    test('거절되면 이유를 알리고 조회를 그대로 둔다', async () => {
        stubHub(() => createErrorResponse(400, 'DRIVE_FOLDER_CIRCULAR_REF', '순환 참조'))
        const result = renderMutations()

        await act(async () => result.current.moveFolder.mutate({ folderId: 'folder-1', parentId: 'folder-1' }))
        await waitFor(() => expect(result.current.moveFolder.isError).toBe(true))
        expect(showError.mock.calls).toEqual([['문구:errorCircularRef']])
        expect(onUnauthorized).not.toHaveBeenCalled()
        expect(listInvalidated()).toEqual([])
    })

    test('로그인이 풀렸으면 알림 대신 화면이 정한 이동을 부른다', async () => {
        stubHub(() => createErrorResponse(401, 'UNAUTHORIZED', '인증이 필요합니다'))
        const result = renderMutations()

        await act(async () => result.current.deleteAsset.mutate(42))
        await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1))
        expect(showError).not.toHaveBeenCalled()
    })

    test('오프라인이면 기다리지 않고 바로 알린다', async () => {
        stubHub(() => Promise.reject(new TypeError('Failed to fetch')))
        const result = renderMutations()

        onlineManager.setOnline(false)
        await act(async () => result.current.deleteAsset.mutate(42))
        await waitFor(() => expect(result.current.deleteAsset.isError).toBe(true))
        expect(showError.mock.calls).toEqual([['문구:errorNetwork']])
    })
})
