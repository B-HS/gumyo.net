import { afterAll, afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveAsset, DriveItem } from '@entities/drive/drive.type'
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

const { FolderRail } = await import('@widgets/storage/folder-rail/folder-rail.client')
const { FolderTreeSheet } = await import('@widgets/storage/folder-rail/folder-tree-sheet.client')

notifyManager.setScheduler(queueMicrotask)

const USER_ID = 'u1'
const INITIAL_WIDTH_PX = window.innerWidth
const WIDE_PX = 1440
const PHONE_PX = 390
const FOLDERS = [
    createDriveFolderContent({ id: 'work', name: 'Work', assetCount: 1 }),
    createDriveFolderContent({ id: 'reports', name: 'Reports', parentId: 'work' }),
]
const HOME_IMAGE = createDriveAsset({ id: 1, originalName: 'home.jpg' })
const WORK_FILE = createDriveAsset({ id: 2, originalName: 'plan.txt', mimeType: 'text/plain', kind: 'document', folderId: 'work' })
const QUOTA = { used: 10, total: 100, remaining: 90, limits: { maxFileBytes: 100, blockedExtensions: [] } }

let failing: string | null

const notifyResize = () => window.dispatchEvent(new Event('resize'))

const resizeTo = (width: number) => {
    notifyResize()
    Object.assign(window, { innerWidth: width })
    notifyResize()
}

const listFiles = (files: readonly DriveAsset[]) =>
    Response.json({ success: true, data: files, pagination: { page: 1, limit: 100, total: files.length, totalPages: 1 } })

const stubDrive = () =>
    stubHub(({ path }) => {
        const { pathname, searchParams } = new URL(path, 'http://hub.test')
        const name = pathname.split('/').at(-1) ?? ''
        if (name === failing) return createErrorResponse(500, 'INTERNAL_ERROR', '실패')
        if (name === 'folders') return createDataResponse(FOLDERS)
        if (name === 'assets')
            return listFiles([HOME_IMAGE, WORK_FILE].filter(({ folderId }) => (folderId ?? 'root') === searchParams.get('folderId')))
        return createDataResponse(QUOTA)
    })

const listReadFolders = (calls: ReturnType<typeof stubDrive>) =>
    calls.flatMap(({ path }) => (path.includes('/assets') ? [new URL(path, 'http://hub.test').searchParams.get('folderId')] : []))

const renderPart = (Part: typeof FolderRail) =>
    render(<Part userId={USER_ID} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })

const findRow = (name: string) => screen.findByRole('button', { name })
const listActions = () => screen.getAllByRole('menuitem').map(({ textContent }) => textContent)
const readView = (folderId: string | null) => selectFolderView(folderId)(useStorageStore.getState())

beforeEach(() => {
    failing = null
    resizeTo(WIDE_PX)
    window.history.replaceState(null, '', '/storage')
    useStorageStore.getState().reset()
})

afterEach(() => {
    mock.restore()
})

afterAll(() => {
    resizeTo(INITIAL_WIDTH_PX)
})

describe('조회', () => {
    test('접힌 폴더의 파일은 조회하지 않고 펼치면 한 번 읽는다', async () => {
        const calls = stubDrive()
        renderPart(FolderRail)
        const work = await findRow('Work')
        await findRow('home.jpg')
        expect(listReadFolders(calls)).toEqual(['root'])
        expect(screen.queryByRole('button', { name: 'Reports' })).toBeNull()

        fireEvent.click(work)
        await findRow('plan.txt')
        expect(screen.getByRole('button', { name: 'Reports' })).toBeDefined()
        expect(listReadFolders(calls)).toEqual(['root', 'work'])
        expect(calls.filter(({ path }) => path.includes('/folders'))).toHaveLength(1)
    })

    test('파일만 실패하면 폴더는 그대로 보이고 다시 시도하면 파일이 나온다', async () => {
        failing = 'assets'
        stubDrive()
        renderPart(FolderRail)
        const retry = await findRow('다시 시도')
        expect(screen.getByRole('button', { name: 'Work' })).toBeDefined()

        failing = null
        fireEvent.click(retry)
        await findRow('home.jpg')
        expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull()
    })

    test('폴더만 실패하면 파일은 그대로 보인다', async () => {
        failing = 'folders'
        stubDrive()
        renderPart(FolderRail)

        await findRow('다시 시도')
        await findRow('home.jpg')
    })
})

describe('줄의 메뉴', () => {
    test.each<[string, DriveItem, string[]]>([
        ['Work', { kind: 'folder', data: FOLDERS[0] }, ['이름 변경', '이동', '삭제']],
        ['home.jpg', { kind: 'asset', data: HOME_IMAGE }, ['이름 변경', '다운로드', '미리보기', '이동', '삭제']],
    ])('%s 에서 지우면 그 항목만 창에 넘기고 고른 것과 펼침은 그대로다', async (name, item, actions) => {
        const selectedItems: DriveItem[] = [{ kind: 'asset', data: WORK_FILE }]
        useStorageStore.getState().updateFolderView(null, { selectedItems })
        stubDrive()
        renderPart(FolderRail)

        fireEvent.contextMenu(await findRow(name))
        expect(listActions()).toEqual(actions)
        fireEvent.click(screen.getByRole('menuitem', { name: '삭제' }))

        const { dialog, expandedFolderIds } = useStorageStore.getState()
        expect(dialog).toEqual({ kind: 'delete', items: [item], place: 'tree' })
        expect(readView(null).selectedItems).toBe(selectedItems)
        expect(expandedFolderIds).toEqual([])
    })
})

test('파일을 누르면 다른 폴더의 것이라도 고르고 상세를 연다', async () => {
    useStorageStore.getState().setFolderExpanded('work', true)
    stubDrive()
    renderPart(FolderRail)
    const row = await findRow('plan.txt')
    fireEvent.click(row)

    const item: DriveItem = { kind: 'asset', data: WORK_FILE }
    expect(readView(null)).toMatchObject({ selectedItems: [item], detailItem: item })
    expect(row.getAttribute('aria-pressed')).toBe('true')
})

test('새 폴더는 지금 연 폴더 안에 만든다', async () => {
    window.history.replaceState(null, '', '/storage?folder=work')
    stubDrive()
    renderPart(FolderRail)
    fireEvent.click(await findRow('새 폴더'))

    expect(useStorageStore.getState().dialog).toEqual({ kind: 'create-folder', parentId: 'work' })
})

describe('휴대폰의 시트', () => {
    const openSheet = () => {
        resizeTo(PHONE_PX)
        stubDrive()
        renderPart(FolderTreeSheet)
        act(() => useStorageStore.getState().setTreeSheetOpen(true))
    }

    test('폴더를 한 번 누르면 열고 펼친 뒤 닫힌다', async () => {
        openSheet()
        fireEvent.click(await findRow('Work'))

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(window.location.search).toBe('?folder=work')
        expect(useStorageStore.getState().expandedFolderIds).toEqual(['work'])
    })

    test('창이 넓어지면 닫히고 다시 좁아져도 열리지 않는다', async () => {
        openSheet()
        await findRow('Work')
        act(() => resizeTo(WIDE_PX))

        expect(useStorageStore.getState().isTreeSheetOpen).toBe(false)
        act(() => resizeTo(PHONE_PX))
        expect(screen.queryByRole('dialog')).toBeNull()
    })
})
