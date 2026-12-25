import { beforeEach, describe, expect, test } from 'bun:test'
import type { DriveItem } from '@entities/drive/drive.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'

const FOLDER_ID = 'folder-1'
const FOLDER: DriveItem = { kind: 'folder', data: createDriveFolder({ id: FOLDER_ID }) }
const PHOTO: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1 }) }
const REPORT: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 2, originalName: 'report.pdf' }) }

const getStore = () => useStorageStore.getState()

const getView = (folderId: string | null = null) => selectFolderView(folderId)(getStore())

beforeEach(() => getStore().reset())

test('처음에는 격자, 생성일 내림차순, 홈의 첫 쪽이고 고른 것이 없다', () => {
    expect(getStore()).toMatchObject({ viewMode: 'grid', sortField: 'created', sortOrder: 'desc', kindFilter: null, dialog: null })
    expect(getView()).toMatchObject({ page: 1, selectedItems: [], detailItem: null })
})

test('보기 방식을 바꾼다', () => {
    getStore().setViewMode('list')

    expect(getStore().viewMode).toBe('list')
})

describe('폴더마다 따로 두는 것', () => {
    test('쪽, 고른 것, 상세를 하나씩 바꿔도 나머지가 남는다', () => {
        getStore().updateFolderView(null, { page: 5 })
        getStore().updateFolderView(null, { selectedItems: [PHOTO] })
        getStore().updateFolderView(null, { detailItem: PHOTO })

        expect(getView()).toMatchObject({ page: 5, selectedItems: [PHOTO], detailItem: PHOTO })
    })

    test('폴더가 바뀌면 쪽과 고른 것과 상세가 비고, 돌아와도 되살아나지 않는다', () => {
        getStore().updateFolderView(null, { page: 3 })
        getStore().updateFolderView(null, { selectedItems: [PHOTO], detailItem: PHOTO })

        expect(getView(FOLDER_ID)).toEqual({ page: 1, selectedItems: [], detailItem: null })

        getStore().updateFolderView(FOLDER_ID, { selectedItems: [REPORT] })

        expect(getView(FOLDER_ID)).toMatchObject({ page: 1, selectedItems: [REPORT], detailItem: null })
        expect(getView()).toEqual({ page: 1, selectedItems: [], detailItem: null })
    })

    test('저장되지 않은 폴더는 늘 같은 객체를 돌려준다', () => {
        expect(getView('other')).toBe(getView('another'))
    })

    test('쪽이 바뀌면 고른 것을 비우고, 같은 쪽이면 남긴다', () => {
        getStore().updateFolderView(null, { selectedItems: [PHOTO] })
        getStore().updateFolderView(null, { page: 1 })
        expect(getView().selectedItems).toEqual([PHOTO])

        getStore().updateFolderView(null, { page: 2 })
        expect(getView()).toMatchObject({ page: 2, selectedItems: [] })
    })
})

describe('정렬과 필터', () => {
    beforeEach(() => {
        getStore().updateFolderView(FOLDER_ID, { page: 3 })
        getStore().updateFolderView(FOLDER_ID, { selectedItems: [PHOTO] })
    })

    test('정렬을 바꾸면 첫 쪽으로 가고 고른 것을 비운다', () => {
        getStore().setSort('name', 'asc')

        expect(getStore()).toMatchObject({ sortField: 'name', sortOrder: 'asc' })
        expect(getView(FOLDER_ID)).toMatchObject({ page: 1, selectedItems: [] })
    })

    test('종류를 고르거나 풀면 첫 쪽으로 가고 고른 것을 비운다', () => {
        getStore().setKindFilter('image')
        expect(getStore().kindFilter).toBe('image')
        expect(getView(FOLDER_ID)).toMatchObject({ page: 1, selectedItems: [] })

        getStore().setKindFilter(null)
        expect(getStore().kindFilter).toBeNull()
    })
})

describe('항목의 복사본', () => {
    test('바뀐 항목을 고른 것과 상세에서 함께 바꾼다', () => {
        const renamed: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1, originalName: 'renamed.jpg' }) }
        getStore().updateFolderView(null, { selectedItems: [FOLDER, PHOTO], detailItem: PHOTO })
        getStore().replaceItem(renamed)

        expect(getView()).toMatchObject({ selectedItems: [FOLDER, renamed], detailItem: renamed })
    })

    test('고르지 않은 항목이 바뀌면 고른 것의 배열이 그대로다', () => {
        const selectedItems = [PHOTO]
        getStore().updateFolderView(null, { selectedItems })
        getStore().replaceItem(REPORT)
        getStore().forgetItems(['2'])

        expect(getView().selectedItems).toBe(selectedItems)
    })

    test('없어진 항목을 고른 것, 상세, 펼친 폴더에서 뺀다', () => {
        getStore().setFolderExpanded(FOLDER_ID, true)
        getStore().updateFolderView(null, { selectedItems: [FOLDER, PHOTO], detailItem: FOLDER })
        getStore().forgetItems([FOLDER_ID])

        expect(getView()).toMatchObject({ selectedItems: [PHOTO], detailItem: null })
        expect(getStore().expandedFolderIds).toEqual([])
    })
})

test('폴더를 펼치고 접는다. 두 번 펼쳐도 한 번만 담는다', () => {
    getStore().setFolderExpanded(FOLDER_ID, true)
    getStore().setFolderExpanded(FOLDER_ID, true)
    expect(getStore().expandedFolderIds).toEqual([FOLDER_ID])

    getStore().setFolderExpanded(FOLDER_ID, false)
    expect(getStore().expandedFolderIds).toEqual([])
})

test('창은 하나만 열린다', () => {
    getStore().openDialog({ kind: 'delete', items: [FOLDER] })
    getStore().openDialog({ kind: 'rename', item: FOLDER, place: 'tree' })
    expect(getStore().dialog).toEqual({ kind: 'rename', item: FOLDER, place: 'tree' })

    getStore().closeDialog()
    expect(getStore().dialog).toBeNull()
})

test('올리기의 진행을 바꾸고 끝난 것과 하나를 지운다', () => {
    getStore().addUploads([
        { id: 'u1', fileName: 'a.txt', progress: 0, status: 'pending' },
        { id: 'u2', fileName: 'b.txt', progress: 0, status: 'pending' },
    ])
    getStore().updateUpload('u1', { progress: 50, status: 'uploading' })
    expect(getStore().uploads.map(({ progress }) => progress)).toEqual([50, 0])

    getStore().updateUpload('u1', { status: 'done' })
    getStore().clearDoneUploads()
    expect(getStore().uploads.map(({ id }) => id)).toEqual(['u2'])

    getStore().removeUpload('u2')
    expect(getStore().uploads).toEqual([])
})

test('reset 은 모두 처음으로 돌린다', () => {
    getStore().setViewMode('list')
    getStore().setTreeSheetOpen(true)
    getStore().updateFolderView(FOLDER_ID, { selectedItems: [PHOTO] })
    getStore().setDeleteProgress({ id: 'd1', current: 1, total: 2, failed: 0 })
    getStore().reset()

    expect(getStore()).toMatchObject({ viewMode: 'grid', isTreeSheetOpen: false, deleteProgress: null })
    expect(getView(FOLDER_ID).selectedItems).toEqual([])
})
