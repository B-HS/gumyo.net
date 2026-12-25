import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { deleteAdminDriveAsset, listAdminDriveAssets, listAdminDriveFolders, listDriveMoves } from '@entities/gumyo/drive-admin/drive-admin.api'
import { useDeleteAdminDriveAsset } from '@entities/gumyo/drive-admin/drive-admin.query'
import { readStorageTiers } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const CREATED_AT = '2026-12-25T00:30:00.000Z'
const PAGINATION = { page: 1, limit: 20, total: 1, totalPages: 1 }
const OWNER = { userId: 'user-1', userEmail: 'user@example.com' }

const ASSET = {
    ...OWNER,
    id: 7,
    originalName: '보고서.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    folderId: null,
    folderName: null,
    storageTiers: 'L1,L3',
    uploadStatus: 'ready',
    isPublic: false,
    accessCount: 3,
    lastViewedAt: null,
    createdAt: CREATED_AT,
} as const
const FOLDER = {
    ...OWNER,
    id: 'folder-2',
    name: '2026',
    parentId: 'folder-1',
    path: [
        { id: 'folder-1', name: '문서' },
        { id: 'folder-2', name: '2026' },
    ],
    assetCount: 2,
    totalBytes: 4096,
    createdAt: CREATED_AT,
}
const MOVE = {
    ...OWNER,
    id: 1,
    assetId: 7,
    originalName: '보고서.pdf',
    action: 'evict_l1',
    fromTier: 'L1',
    toTier: 'L3',
    reason: '30일 미접근',
    createdAt: CREATED_AT,
}

const createPageResponse = (data: readonly unknown[]) => Response.json({ success: true, data, pagination: PAGINATION })

afterEach(() => {
    mock.restore()
})

describe('관리자의 파일 조회', () => {
    test('파일 목록은 조건을 보내고 소유자와 저장 위치를 받는다', async () => {
        const calls = stubHub(() => createPageResponse([{ ...ASSET, kind: 'document' }]))

        expect(await listAdminDriveAssets({ page: 2, folderId: 'root', tier: 'L1', status: 'ready', sort: 'lastViewedAt', order: 'desc' })).toEqual({
            data: [ASSET],
            pagination: PAGINATION,
        })
        expect(calls[0]?.path).toBe('/api/drive/admin/assets?page=2&folderId=root&tier=L1&status=ready&sort=lastViewedAt&order=desc')
    })

    test('폴더 목록은 위에서부터의 경로를 담는다', async () => {
        const calls = stubHub(() => createPageResponse([FOLDER]))

        expect((await listAdminDriveFolders({ q: '20', userId: 'user-1' })).data).toEqual([FOLDER])
        expect(calls[0]?.path).toBe('/api/drive/admin/folders?q=20&userId=user-1')
    })

    test('이동 기록은 한국의 하루로 거르고 모르는 동작도 받는다', async () => {
        const moves = [MOVE, { ...MOVE, id: 2, action: 'replicate_l2' }]
        const calls = stubHub(() => createPageResponse(moves))

        expect((await listDriveMoves({ assetId: 7, from: '2026-12-01', to: '2026-12-02' })).data).toEqual(moves)
        expect(Object.fromEntries(new URL(calls[0]?.path ?? '', 'http://hub.test').searchParams)).toEqual({
            assetId: '7',
            from: '2026-12-01T00:00:00+09:00',
            to: '2026-12-02T23:59:59.999+09:00',
        })
    })
})

describe('관리자의 파일 삭제', () => {
    test('고른 파일 하나만 지운다', async () => {
        const calls = stubHub(() => createDataResponse({ id: 7 }))

        expect(await deleteAdminDriveAsset(7)).toEqual({ id: 7 })
        expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual(['DELETE /api/drive/admin/assets/7'])
    })

    test.each([
        ['지우면', () => createDataResponse({ id: 7 }), true],
        ['이미 없는 파일이면', () => createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', 'Asset not found'), true],
        ['권한이 없으면', () => createErrorResponse(403, 'FORBIDDEN', 'Forbidden'), false],
    ])('%s 목록을 다시 읽을지 정한다', async (_name, respond, isReadAgain) => {
        stubHub(respond)
        const queryClient = new QueryClient()
        const keys = [CONSOLE_QUERY_KEY.DRIVE_ASSETS.LIST({}), CONSOLE_QUERY_KEY.DRIVE_FOLDERS.LIST({}), CONSOLE_QUERY_KEY.DRIVE_MOVES.LIST({})]
        keys.forEach((queryKey) => queryClient.setQueryData(queryKey, { data: [], pagination: PAGINATION }))
        const { result } = renderHook(() => useDeleteAdminDriveAsset(), { wrapper: createQueryWrapper(queryClient) })

        act(() => result.current.mutate(7))
        await waitFor(() => expect(result.current.isPending).toBe(false))

        expect(keys.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)).toEqual(keys.map(() => isReadAgain))
    })
})

test('저장 위치의 글자를 이름으로 나누고 쓰지 않는 값은 뺀다', () => {
    expect(['L1,L3', 'L3', 'L2', ''].map(readStorageTiers)).toEqual([['fast', 'google-drive'], ['google-drive'], [], []])
})
