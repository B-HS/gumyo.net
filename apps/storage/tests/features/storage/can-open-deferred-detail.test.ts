import { describe, expect, test, beforeEach } from 'bun:test'

import { useStorageStore } from '@shared/store/storage-store'
import type { DriveFolder, DriveItem } from '@entities/drive/type'
import { canOpenDeferredDetail } from '@/features/storage/file-grid/can-open-deferred-detail'

const mockFolder: DriveFolder = {
    id: 'folder-1',
    userId: 'user-1',
    name: 'Documents',
    parentId: null,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
}

const selectAndSnapshot = (id: string) => {
    useStorageStore.getState().select(id)
    return useStorageStore.getState().selectedIds
}

describe('canOpenDeferredDetail', () => {
    beforeEach(() => {
        const store = useStorageStore.getState()
        store.clearSelection()
        store.setPreview(null, null)
        store.setDeleteTarget(null)
        store.setRenameTarget(null)
    })

    test('클릭 뒤 아무 일도 없으면 상세를 연다', () => {
        const snapshot = selectAndSnapshot('folder-1')

        expect(canOpenDeferredDetail(snapshot)).toBe(true)
    })

    test('간격 안에 선택이 바뀌면(Esc · 다른 항목 클릭) 상세를 열지 않는다', () => {
        const snapshot = selectAndSnapshot('folder-1')
        useStorageStore.getState().clearSelection()

        expect(canOpenDeferredDetail(snapshot)).toBe(false)
    })

    test('간격 안에 삭제 · 이름 변경 대화상자가 열리면 상세를 열지 않는다', () => {
        const folderItem: DriveItem = { kind: 'folder', data: mockFolder }
        const snapshot = selectAndSnapshot('folder-1')

        useStorageStore.getState().setDeleteTarget([folderItem])
        expect(canOpenDeferredDetail(snapshot)).toBe(false)

        useStorageStore.getState().setDeleteTarget(null)
        useStorageStore.getState().setRenameTarget(folderItem)
        expect(canOpenDeferredDetail(snapshot)).toBe(false)
    })
})
