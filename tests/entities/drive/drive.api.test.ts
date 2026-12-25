import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import {
    createFolder,
    deleteAsset,
    deleteFolder,
    getAssetDetail,
    getFolderDetail,
    getQuota,
    listAssets,
    listFolders,
    updateAsset,
    updateFolder,
} from '@entities/drive/drive.api'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import type { HubRequest } from '@shared/api/client-fetch'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 }
const assetDetail = { ...createDriveAsset(), fileHash: 'hash', lastViewedAt: null, url: 'https://files.test/photo.jpg?signature=1' }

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
        expect(calls.map(({ path }) => path)).toEqual(['/api/drive/assets?folderId=root&page=2&limit=20&sort=name&order=asc', '/api/drive/assets'])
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
        await getQuota(createRequest({ success: true, data: { used: 1, total: 10, remaining: 9 } }))
        expect(paths).toEqual(['/api/drive/folders', '/api/drive/assets', '/api/drive/quota'])
        expect(calls).toEqual([])
    })
})

describe('변경', () => {
    test('hub 가 일부 항목만 돌려줘도 성공으로 본다', async () => {
        const calls = stubHub(({ method, path }) => {
            if (method === 'POST') return createDataResponse({ id: 'folder-2', userId: 'u1', parentId: null, name: '사진' })
            return createDataResponse({ id: path.includes('/assets/') ? 42 : 'folder-1' })
        })

        await createFolder({ name: '사진', parentId: null })
        await updateFolder('folder-1', { parentId: null })
        await deleteFolder('folder-1')
        await updateAsset(42, { isPublic: true })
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

    test('거절되면 hub 의 코드로 던진다', async () => {
        stubHub(() => createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', '파일을 찾을 수 없습니다'))

        await expect(deleteAsset(42)).rejects.toMatchObject({ code: 'DRIVE_ASSET_NOT_FOUND', status: 404 })
    })
})
