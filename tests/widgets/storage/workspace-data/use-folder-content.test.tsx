import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveAsset, DriveFolderContent } from '@entities/drive/drive.type'
import { useStorageStore } from '@features/storage/store/storage-store'
import { QUERY_KEY } from '@shared/query/query-key'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ replace }),
    useSearchParams: () => new URLSearchParams(window.location.search),
}))
mockNextIntl(koMessages)

const { showError } = setUpFakeToast()
const { useFolderContent } = await import('@widgets/storage/workspace-data/use-folder-content')

notifyManager.setScheduler(queueMicrotask)

const USER_ID = 'u1'
const PAGE_SIZE = 20

let folders: DriveFolderContent[]
let files: DriveAsset[]
let respondToFiles: ((search: URLSearchParams) => Response | Promise<Response> | null) | null
let respondToFolders: (() => Response) | null
let queryClient: QueryClient

const createFiles = (count: number, folderId: string | null = null) =>
    Array.from({ length: count }, (_, index) => createDriveAsset({ id: index + 1, originalName: `${index + 1}.jpg`, folderId }))

const answerFiles = (search: URLSearchParams) => {
    const page = Number(search.get('page'))
    const found = files.filter(
        ({ folderId, kind }) => (folderId ?? 'root') === search.get('folderId') && (search.get('kind') === null || kind === search.get('kind')),
    )
    return Response.json({
        success: true,
        data: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
        pagination: { page, limit: PAGE_SIZE, total: found.length, totalPages: Math.ceil(found.length / PAGE_SIZE) },
    })
}

const stubDrive = () =>
    stubHub(({ path }) => {
        const { pathname, searchParams } = new URL(path, 'http://hub.test')
        if (pathname.endsWith('/folders')) return respondToFolders?.() ?? createDataResponse(folders)
        return respondToFiles?.(searchParams) ?? answerFiles(searchParams)
    })

const listFilePages = (calls: ReturnType<typeof stubDrive>) =>
    calls.flatMap(({ path }) => (path.includes('/assets') ? [new URL(path, 'http://hub.test').searchParams.get('page')] : []))

const renderContent = (address = '/storage') => {
    window.history.replaceState(null, '', address)
    return renderHook(() => useFolderContent(USER_ID), { wrapper: createQueryWrapper(queryClient) })
}

beforeEach(() => {
    folders = []
    files = []
    respondToFiles = null
    respondToFolders = null
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    useStorageStore.getState().reset()
    replace.mockClear()
})

afterEach(() => {
    mock.restore()
})

describe('목록', () => {
    test('폴더를 앞에, 파일을 뒤에 두고 같은 쪽은 한 번만 묻는다', async () => {
        folders = [
            createDriveFolderContent({ id: 'a', name: 'A', createdAt: '2026-01-01T00:00:00.000Z' }),
            createDriveFolderContent({ id: 'b', name: 'B', createdAt: '2026-02-01T00:00:00.000Z' }),
            createDriveFolderContent({ id: 'c', name: 'C', parentId: 'a' }),
        ]
        files = createFiles(1)
        const calls = stubDrive()
        const { result } = renderContent()

        await waitFor(() => expect(result.current.isFilesLoading || result.current.isFoldersLoading).toBe(false))
        expect(result.current.items.map(({ data }) => data.id)).toEqual(['b', 'a', 1])
        expect(result.current.folders).toHaveLength(3)
        expect(calls).toHaveLength(2)
    })

    test('둘째 쪽에는 폴더가 없다', async () => {
        folders = [createDriveFolderContent()]
        files = createFiles(21)
        stubDrive()
        const { result } = renderContent()
        await waitFor(() => expect(result.current.items).toHaveLength(21))

        act(() => useStorageStore.getState().updateFolderView(null, { page: 2 }))
        await waitFor(() => expect(result.current.isRefreshing).toBe(false))
        expect(result.current.items.map(({ data }) => data.id)).toEqual([21])
        expect([result.current.page, result.current.totalPages, result.current.total]).toEqual([2, 2, 21])
    })
})

describe('쪽이 줄었을 때', () => {
    test('셋째 쪽을 보다 두 쪽이 되면 둘째 쪽을 읽고 빈 폴더로 보이지 않는다', async () => {
        files = createFiles(41)
        const calls = stubDrive()
        useStorageStore.getState().updateFolderView(null, { page: 3 })
        const seen: [number, number, boolean][] = []
        window.history.replaceState(null, '', '/storage')
        const { result } = renderHook(
            () => {
                const content = useFolderContent(USER_ID)
                seen.push([content.page, content.files.length, content.isFilesLoading])
                return content
            },
            { wrapper: createQueryWrapper(queryClient) },
        )
        await waitFor(() => expect(result.current.files.map(({ id }) => id)).toEqual([41]))

        files = files.slice(0, 40)
        calls.length = 0
        await act(() => queryClient.invalidateQueries({ queryKey: QUERY_KEY.DRIVE.USER(USER_ID) }))
        await waitFor(() => expect(result.current.files).toHaveLength(20))
        expect([result.current.page, result.current.totalPages]).toEqual([2, 2])
        expect(listFilePages(calls)).toEqual(['3', '2'])
        expect(seen.filter(([, count, isLoading]) => count === 0 && !isLoading)).toEqual([])
    })

    test('파일을 모두 지우면 첫 쪽의 빈 폴더다', async () => {
        const calls = stubDrive()
        useStorageStore.getState().updateFolderView(null, { page: 2 })
        const { result } = renderContent()

        await waitFor(() => expect(listFilePages(calls)).toEqual(['2', '1']))
        await waitFor(() => expect(result.current.isFilesLoading).toBe(false))
        expect([result.current.page, result.current.totalPages, result.current.total]).toEqual([1, 1, 0])
    })
})

describe('이전 결과', () => {
    test('같은 폴더에서 조건을 바꾸면 새 결과가 올 때까지 이전 파일을 남긴다', async () => {
        files = createFiles(2)
        stubDrive()
        const { result } = renderContent()
        await waitFor(() => expect(result.current.files).toHaveLength(2))

        act(() => useStorageStore.getState().setKindFilter('video'))
        expect([result.current.files.length, result.current.isRefreshing, result.current.isFilesLoading]).toEqual([2, true, false])
        await waitFor(() => expect(result.current.isRefreshing).toBe(false))
        expect(result.current.files).toEqual([])
    })

    test('폴더를 바꾸면 이전 폴더의 파일을 보이지 않는다', async () => {
        folders = [createDriveFolderContent()]
        files = createFiles(2)
        stubDrive()
        const { result, rerender } = renderContent()
        await waitFor(() => expect(result.current.files).toHaveLength(2))

        window.history.replaceState(null, '', '/storage?folder=folder-1')
        rerender()
        expect([result.current.files.length, result.current.isFilesLoading]).toEqual([0, true])
        await waitFor(() => expect(result.current.isFilesLoading).toBe(false))
    })
})

describe('실패', () => {
    test('파일만 실패하면 폴더는 남고 다시 시도하면 나온다', async () => {
        folders = [createDriveFolderContent()]
        files = createFiles(1)
        respondToFiles = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')
        stubDrive()
        const { result } = renderContent()
        await waitFor(() => expect(result.current.hasFilesFailed).toBe(true))
        await waitFor(() => expect(result.current.childFolders).toHaveLength(1))
        expect(result.current.hasFoldersFailed).toBe(false)

        respondToFiles = null
        act(() => result.current.retryFiles())
        await waitFor(() => expect(result.current.files).toHaveLength(1))
        expect(result.current.hasFilesFailed).toBe(false)
        expect(replace).not.toHaveBeenCalled()
    })

    test('로그인이 풀렸으면 보던 폴더로 돌아오는 로그인 화면을 한 번 연다', async () => {
        respondToFiles = () => createErrorResponse(401, 'UNAUTHORIZED', '인증이 필요합니다')
        respondToFolders = () => createErrorResponse(401, 'UNAUTHORIZED', '인증이 필요합니다')
        stubDrive()
        renderContent('/storage?folder=folder-1')

        await waitFor(() => expect(replace.mock.calls).toEqual([['/login?next=%2Fstorage%3Ffolder%3Dfolder-1']]))
        expect(showError).not.toHaveBeenCalled()
    })
})

describe('없는 폴더', () => {
    test('목록에 없는 폴더면 홈으로 바꾸고 여러 조각이 함께 읽어도 한 번만 알린다', async () => {
        stubDrive()
        window.history.replaceState(null, '', '/storage?folder=gone')
        renderHook(() => [useFolderContent(USER_ID), useFolderContent(USER_ID)], { wrapper: createQueryWrapper(queryClient) })

        await waitFor(() => expect(showError.mock.calls).toEqual([['폴더를 찾을 수 없습니다.']]))
        expect([window.location.pathname, window.location.search]).toEqual(['/storage', ''])
    })

    test('폴더 목록을 읽지 못했으면 주소를 그대로 둔다', async () => {
        respondToFolders = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')
        stubDrive()
        const { result } = renderContent('/storage?folder=folder-1')

        await waitFor(() => expect(result.current.hasFoldersFailed).toBe(true))
        expect(window.location.search).toBe('?folder=folder-1')
        expect(showError).not.toHaveBeenCalled()
    })
})
