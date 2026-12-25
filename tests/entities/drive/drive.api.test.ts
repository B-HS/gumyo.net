import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import {
    createFolder,
    deleteAsset,
    deleteDriveItems,
    deleteFolder,
    getAssetDetail,
    getFolderDetail,
    getQuota,
    listAssets,
    listFolders,
    listFolderTree,
    moveDriveItems,
    setDriveVisibility,
    updateAsset,
    updateFolder,
} from '@entities/drive/drive.api'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import type { HubRequest } from '@shared/api/client-fetch'
import { createDriveAsset, createDriveFolder, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 }
const assetDetail = { ...createDriveAsset(), fileHash: 'hash', accessCount: 3, lastViewedAt: null, url: 'https://files.test/photo.jpg?signature=1' }

afterEach(() => {
    mock.restore()
})

describe('조회', () => {
    test('홈의 폴더는 조건 없이, 하위 폴더는 parentId 로 읽는다', async () => {
        const folder = createDriveFolder()
        const calls = stubHub(() => createDataResponse([folder]))

        expect(await listFolders()).toEqual([folder])
        await listFolders('folder-1')
        expect(calls.map(({ path }) => path)).toEqual(['/api/drive/folders', '/api/drive/folders?parentId=folder-1'])
        expect(calls[0]?.init.credentials).toBe('include')
    })

    test('폴더 전체는 바로 아래 파일의 수와 크기를 담는다', async () => {
        const folders = [createDriveFolderContent({ assetCount: 2, sizeBytes: 30 })]
        const calls = stubHub(() => createDataResponse(folders))

        expect(await listFolderTree()).toEqual(folders)
        expect(calls.map(({ path }) => path)).toEqual(['/api/drive/folders?scope=all'])
    })

    test('폴더 상세는 경로를 담는다', async () => {
        const detail = {
            id: 'folder-1',
            name: 'Documents',
            parentId: null,
            breadcrumb: [{ id: 'folder-1', name: 'Documents' }],
            createdAt: '2026-12-01T00:00:00.000Z',
            updatedAt: '2026-12-01T00:00:00.000Z',
        }
        const calls = stubHub(() => createDataResponse(detail))

        expect(await getFolderDetail('folder/1')).toEqual(detail)
        expect(calls[0]?.path).toBe('/api/drive/folders/folder%2F1')
    })

    test('파일 상태 네 가지를 받고 그 밖의 값은 거절한다', async () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        const statuses = ['preparing', 'uploading', 'ready', 'failed']
        const listWithStatus = (uploadStatuses: readonly string[]) => {
            stubHub(() =>
                Response.json({ success: true, data: uploadStatuses.map((uploadStatus) => ({ ...createDriveAsset(), uploadStatus })), pagination }),
            )
            return listAssets()
        }

        expect((await listWithStatus(statuses)).data.map(({ uploadStatus }) => String(uploadStatus))).toEqual(statuses)
        await expect(listWithStatus(['deleted'])).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
        consoleError.mockRestore()
    })

    test('파일 목록은 넘긴 조건만 보내고 쪽 정보를 함께 준다', async () => {
        const calls = stubHub(() => Response.json({ success: true, data: [createDriveAsset()], pagination }))

        expect(await listAssets({ folderId: DRIVE_ROOT_FOLDER_ID, page: 2, limit: 20, sort: 'name', order: 'asc' })).toEqual({
            data: [createDriveAsset()],
            pagination,
        })
        await listAssets()
        await listAssets({ q: '사진', kind: 'image', uploadStatus: 'ready', isPublic: false, thumbnail: false, sort: 'updated' })
        expect(calls.map(({ path }) => path)).toEqual([
            '/api/drive/assets?folderId=root&page=2&limit=20&sort=name&order=asc',
            '/api/drive/assets',
            `/api/drive/assets?q=${encodeURIComponent('사진')}&kind=image&uploadStatus=ready&isPublic=false&thumbnail=false&sort=updated`,
        ])
    })

    test('전체 쪽 수가 없는 응답을 거절한다', async () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        stubHub(() => Response.json({ success: true, data: [], pagination: { page: 1, limit: 20, total: 0 } }))

        await expect(listAssets()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
        consoleError.mockRestore()
    })

    test('파일 상세의 /api/ 주소는 hub 주소로 바꾸고 서명한 주소는 그대로 둔다', async () => {
        const urls = [assetDetail.url, '/api/drive/assets/42/download']
        stubHub(() => createDataResponse({ ...assetDetail, url: urls.shift() }))

        expect((await getAssetDetail(42)).url).toBe('https://files.test/photo.jpg?signature=1')
        expect((await getAssetDetail(42)).url).toBe('http://localhost:9999/api/drive/assets/42/download')
    })

    test('관리하려고 읽을 때만 조회 수에 넣지 말라고 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(assetDetail))

        await getAssetDetail(42)
        await getAssetDetail(42, { isTracked: true })
        await getAssetDetail(42, { isTracked: false })
        expect(calls.map(({ path }) => path)).toEqual(['/api/drive/assets/42', '/api/drive/assets/42', '/api/drive/assets/42?track=false'])
    })

    test('서버에서는 넘겨받은 요청 함수로 읽는다', async () => {
        const calls = stubHub(() => createDataResponse(null))
        const paths: string[] = []
        const createRequest =
            (body: unknown): HubRequest =>
            async (path, schema) => {
                paths.push(path)
                return schema.parse(body)
            }

        await listFolders(undefined, createRequest({ success: true, data: [] }))
        await listAssets({}, createRequest({ success: true, data: [], pagination }))
        await getQuota(
            createRequest({ success: true, data: { used: 1, total: 10, remaining: 9, limits: { maxFileBytes: 5, blockedExtensions: ['exe'] } } }),
        )
        expect(paths).toEqual(['/api/drive/folders', '/api/drive/assets', '/api/drive/quota'])
        expect(calls).toEqual([])
    })
})

describe('변경', () => {
    test('만들거나 고치면 바뀐 항목 전체를, 지우면 ID 만 받는다', async () => {
        const calls = stubHub(({ method, path }) => {
            const isAsset = path.includes('/assets/')
            if (method === 'DELETE') return createDataResponse({ id: isAsset ? 42 : 'folder-1' })
            return createDataResponse(isAsset ? createDriveAsset({ isPublic: true }) : createDriveFolder({ name: '사진' }))
        })

        expect(await createFolder({ name: '사진', parentId: null })).toEqual(createDriveFolder({ name: '사진' }))
        expect(await updateFolder('folder-1', { parentId: null })).toEqual(createDriveFolder({ name: '사진' }))
        await deleteFolder('folder-1')
        expect(await updateAsset(42, { isPublic: true })).toEqual(createDriveAsset({ isPublic: true }))
        await deleteAsset(42)
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['POST', '/api/drive/folders', { name: '사진', parentId: null }],
            ['PATCH', '/api/drive/folders/folder-1', { parentId: null }],
            ['DELETE', '/api/drive/folders/folder-1', undefined],
            ['PATCH', '/api/drive/assets/42', { isPublic: true }],
            ['DELETE', '/api/drive/assets/42', undefined],
        ])
    })

    test.each(['', '.', '..', 'a'.repeat(37)])('경로를 바꾸거나 길이가 틀린 폴더 ID 로는 요청하지 않는다: %p', async (folderId) => {
        const calls = stubHub(() => createDataResponse(null))

        await expect(getFolderDetail(folderId)).rejects.toThrow()
        await expect(updateFolder(folderId, { name: '사진' })).rejects.toThrow()
        await expect(deleteFolder(folderId)).rejects.toThrow()
        expect(calls).toEqual([])
    })

    test('36자 폴더 ID 까지 받는다', async () => {
        const folderId = crypto.randomUUID()
        const calls = stubHub(() => createDataResponse({ id: folderId }))

        await deleteFolder(folderId)
        expect(calls.map(({ path }) => path)).toEqual([`/api/drive/folders/${folderId}`])
    })

    test('여러 항목은 한 요청으로 보내고 된 것과 안 된 것을 나눠 받는다', async () => {
        const outcome = {
            done: [
                { kind: 'folder' as const, id: 'folder-1' },
                { kind: 'asset' as const, id: 42 },
            ],
            failed: [
                { kind: 'asset' as const, id: 43, code: 'DRIVE_ASSET_NOT_FOUND' },
                { kind: 'folder' as const, id: 'folder-2', code: 'DRIVE_FOLDER_CIRCULAR_REF' },
            ],
        }
        const selection = { assetIds: [42, 43], folderIds: ['folder-1', 'folder-2'] }
        const calls = stubHub(() => createDataResponse(outcome))

        expect(await deleteDriveItems(selection)).toEqual(outcome)
        expect(await moveDriveItems({ ...selection, targetFolderId: null })).toEqual(outcome)
        expect(await setDriveVisibility({ assetIds: [42], isPublic: false })).toEqual(outcome)
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['POST', '/api/drive/items/delete', selection],
            ['POST', '/api/drive/items/move', { ...selection, targetFolderId: null }],
            ['POST', '/api/drive/items/visibility', { assetIds: [42], isPublic: false }],
        ])
    })

    test('거절되면 hub 의 코드로 던진다', async () => {
        stubHub(() => createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', '파일을 찾을 수 없습니다'))

        await expect(deleteAsset(42)).rejects.toMatchObject({ code: 'DRIVE_ASSET_NOT_FOUND', status: 404 })
    })
})
