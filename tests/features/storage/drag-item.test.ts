import { describe, expect, test } from 'bun:test'
import type { DriveItem } from '@entities/drive/drive.type'
import { canDropItems, createDropId, readDraggedItems, readDropFolder } from '@features/storage/drag-item/drag-item'
import { createDriveAsset, createDriveFolder, createDriveFolderContent } from '@tests/support/create-drive-item'

const FOLDERS = [
    createDriveFolderContent({ id: 'work' }),
    createDriveFolderContent({ id: 'reports', parentId: 'work' }),
    createDriveFolderContent({ id: 'photos' }),
]
const WORK: DriveItem = { kind: 'folder', data: createDriveFolder({ id: 'work' }) }
const HOME_FILE: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1 }) }
const WORK_FILE: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 2, folderId: 'work' }) }

test('같은 폴더라도 놓는 곳마다 이름이 다르다', () => {
    expect(
        new Set([createDropId('tree', 'work'), createDropId('path', 'work'), createDropId('content', 'work'), createDropId('tree', null)]).size,
    ).toBe(4)
})

test('끌고 있는 항목과 놓을 폴더를 읽는다. 다른 자료면 null 이다', () => {
    expect(readDraggedItems({ items: [WORK, HOME_FILE] })).toEqual([WORK, HOME_FILE])
    expect(readDropFolder({ folderId: 'work' })).toEqual({ folderId: 'work' })
    expect(readDropFolder({ folderId: null })).toEqual({ folderId: null })
    ;[undefined, {}, { items: [{ kind: 'asset' }] }].forEach((data) => {
        expect(readDraggedItems(data)).toBeNull()
        expect(readDropFolder(data)).toBeNull()
    })
})

describe('canDropItems', () => {
    test('다른 폴더와 홈에는 놓을 수 있다', () => {
        expect(canDropItems([WORK, HOME_FILE], 'photos', FOLDERS)).toBe(true)
        expect(canDropItems([WORK_FILE], null, FOLDERS)).toBe(true)
    })

    test('이미 있는 폴더에는 놓을 수 없다', () => {
        expect(canDropItems([WORK_FILE], 'work', FOLDERS)).toBe(false)
        expect(canDropItems([WORK, HOME_FILE], null, FOLDERS)).toBe(false)
    })

    test('자기 자신과 자기 하위에는 놓을 수 없다', () => {
        expect(canDropItems([WORK], 'work', FOLDERS)).toBe(false)
        expect(canDropItems([HOME_FILE, WORK], 'reports', FOLDERS)).toBe(false)
    })

    test('끄는 것이 없으면 놓을 수 없다', () => {
        expect(canDropItems([], 'work', FOLDERS)).toBe(false)
    })
})
