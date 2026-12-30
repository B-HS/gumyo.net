import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { DndContext } from '@dnd-kit/core'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveAsset, DriveFolderContent } from '@entities/drive/drive.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ replace: mock() }),
    useSearchParams: () => new URLSearchParams(window.location.search),
}))
mockNextIntl(koMessages)

const { ContentPane } = await import('@widgets/storage/content-pane/content-pane.client')

notifyManager.setScheduler(queueMicrotask)

const PAGE_SIZE = 20

let folders: DriveFolderContent[]
let files: DriveAsset[]
let hasFoldersFailure: boolean
let hasFilesFailure: boolean

const createFiles = (count: number) =>
    Array.from({ length: count }, (_, index) => createDriveAsset({ id: index + 1, originalName: `file-${index + 1}.jpg` }))

const answerFiles = (search: URLSearchParams) => {
    const page = Number(search.get('page'))
    const kind = search.get('kind')
    const found = files.filter((file) => (file.folderId ?? 'root') === search.get('folderId') && (kind === null || file.kind === kind))
    return Response.json({
        success: true,
        data: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
        pagination: { page, limit: PAGE_SIZE, total: found.length, totalPages: Math.ceil(found.length / PAGE_SIZE) },
    })
}

const renderPane = () => {
    stubHub(({ path }) => {
        const { pathname, searchParams } = new URL(path, 'http://hub.test')
        const isFolders = pathname.endsWith('/folders')
        if (isFolders ? hasFoldersFailure : hasFilesFailure) return createErrorResponse(500, 'INTERNAL_ERROR', '실패')
        return isFolders ? createDataResponse(folders) : answerFiles(searchParams)
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <DndContext>
            <ContentPane userId='u1' />
        </DndContext>,
        { wrapper: createQueryWrapper(queryClient) },
    )
}

const findItem = (name: RegExp) => screen.findByRole('button', { name })
const queryItem = (name: RegExp) => screen.queryByRole('button', { name })
const readView = () => selectFolderView(null)(useStorageStore.getState())
const listSelectedIds = () => readView().selectedItems.map(({ data }) => data.id)

beforeEach(() => {
    folders = []
    files = []
    hasFoldersFailure = false
    hasFilesFailure = false
    window.history.replaceState(null, '', '/storage')
    useStorageStore.getState().reset()
})

afterEach(() => {
    mock.restore()
})

describe('쪽 이동', () => {
    test('폴더는 첫 쪽에만 보이고 쪽을 옮기면 고른 것이 풀린다', async () => {
        folders = [createDriveFolderContent()]
        files = createFiles(21)
        renderPane()
        fireEvent.click(await findItem(/^file-1\.jpg/))
        expect(listSelectedIds()).toEqual([1])
        expect(queryItem(/^Documents/)).not.toBeNull()
        expect(screen.getByText('21').parentElement?.textContent).toBe('파일 총 21개')

        fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
        expect(queryItem(/^file-1\.jpg/)?.closest('[inert]')).not.toBeNull()
        const nextFile = await findItem(/^file-21\.jpg/)
        expect(nextFile.closest('[inert]')).toBeNull()
        expect(queryItem(/^Documents/)).toBeNull()
        expect(queryItem(/^file-1\.jpg/)).toBeNull()
        expect(listSelectedIds()).toEqual([])
    })

    test('파일이 한 쪽뿐이면 총 개수만 보이고, 파일이 없으면 막대가 없다', async () => {
        files = createFiles(1)
        renderPane()
        await findItem(/^file-1\.jpg/)
        expect(document.querySelector('[data-slot="page-nav"]')?.textContent).toContain('파일 총 1개')
        expect(screen.queryByRole('navigation')).toBeNull()

        act(() => useStorageStore.getState().setKindFilter('video'))
        await screen.findByText('조건에 맞는 파일이 없습니다')
        expect(document.querySelector('[data-slot="page-nav"]')).toBeNull()
    })
})

describe('빈 화면', () => {
    test('빈 폴더를 알린다', async () => {
        renderPane()
        expect(screen.getByRole('status', { name: '불러오는 중' })).toBeDefined()

        await screen.findByText('이 폴더는 비어 있습니다')
        expect(queryItem(/필터 지우기/)).toBeNull()
    })

    test('필터 결과가 없으면 필터를 지울 수 있다', async () => {
        files = createFiles(1)
        useStorageStore.getState().setKindFilter('video')
        renderPane()

        fireEvent.click(await findItem(/^필터 지우기$/))
        expect(screen.queryByText('이 폴더는 비어 있습니다')).toBeNull()
        await findItem(/^file-1\.jpg/)
        expect(useStorageStore.getState().kindFilter).toBeNull()
    })

    test('파일이 없어도 폴더가 있으면 폴더만 보인다', async () => {
        folders = [createDriveFolderContent()]
        useStorageStore.getState().setKindFilter('video')
        renderPane()

        await findItem(/^Documents/)
        expect(screen.queryByText('조건에 맞는 파일이 없습니다')).toBeNull()
    })
})

describe('불러오지 못했을 때', () => {
    test('파일만 실패하면 폴더를 남기고, 다시 시도하는 동안에도 폴더가 보인다', async () => {
        folders = [createDriveFolderContent()]
        files = createFiles(1)
        hasFilesFailure = true
        renderPane()
        const retryButton = await findItem(/다시 시도/)
        const folder = await findItem(/^Documents/)
        expect(folder.compareDocumentPosition(retryButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)

        hasFilesFailure = false
        fireEvent.click(retryButton)
        expect(folder.isConnected).toBe(true)
        await findItem(/^file-1\.jpg/)
        expect(folder.isConnected).toBe(true)
        expect(queryItem(/다시 시도/)).toBeNull()
    })

    test('폴더만 실패하면 파일 위에 알린다', async () => {
        files = createFiles(1)
        hasFoldersFailure = true
        renderPane()
        const file = await findItem(/^file-1\.jpg/)
        const retryButton = await findItem(/다시 시도/)

        expect(retryButton.compareDocumentPosition(file)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    })

    test('둘 다 실패하면 하나만 알리고 한 번에 다시 읽는다', async () => {
        folders = [createDriveFolderContent()]
        files = createFiles(1)
        hasFoldersFailure = true
        hasFilesFailure = true
        renderPane()
        await findItem(/다시 시도/)
        expect(screen.getAllByText('불러오지 못했습니다')).toHaveLength(1)
        expect(screen.queryByText('이 폴더는 비어 있습니다')).toBeNull()

        hasFoldersFailure = false
        hasFilesFailure = false
        fireEvent.click(screen.getByRole('button', { name: /다시 시도/ }))
        await findItem(/^Documents/)
        await findItem(/^file-1\.jpg/)
    })
})

describe('고르기와 상세', () => {
    test('목록에서 고름을 풀면 그 항목의 상세만 닫는다', async () => {
        files = createFiles(2)
        useStorageStore.getState().setViewMode('list')
        renderPane()
        const [first, second] = [
            await screen.findByRole('checkbox', { name: 'file-1.jpg 선택' }),
            screen.getByRole('checkbox', { name: 'file-2.jpg 선택' }),
        ]
        fireEvent.click(first)
        fireEvent.click(second)
        expect(listSelectedIds()).toEqual([1, 2])

        act(() => useStorageStore.getState().updateFolderView(null, { detailItem: { kind: 'asset', data: files[0] } }))
        fireEvent.click(second)
        expect(readView().detailItem?.data.id).toBe(1)
        fireEvent.click(first)
        expect(readView().detailItem).toBeNull()
        expect(listSelectedIds()).toEqual([])
    })

    test('Shift 와 함께 누르면 보이는 순서대로 폴더와 파일을 함께 고른다', async () => {
        folders = [createDriveFolderContent()]
        files = createFiles(2)
        renderPane()
        fireEvent.click(await findItem(/^file-2\.jpg/))
        fireEvent.click(await findItem(/^Documents/), { shiftKey: true })

        expect(listSelectedIds()).toEqual(['folder-1', 1, 2])
    })

    test('이미지를 두 번 누르면 크게 보는 창을 연다', async () => {
        files = createFiles(1)
        renderPane()
        const file = await findItem(/^file-1\.jpg/)
        fireEvent.click(file)
        fireEvent.click(file)

        expect(useStorageStore.getState().dialog).toEqual({ kind: 'preview', asset: files[0], place: 'content' })
    })
})
