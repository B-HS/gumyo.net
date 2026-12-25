import { describe, expect, test } from 'bun:test'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId, getItemName, isImageAsset, splitDriveSelection, toDriveSelection } from '@entities/drive/drive.util'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'

const folderItem: DriveItem = { kind: 'folder', data: createDriveFolder() }
const imageItem: DriveItem = { kind: 'asset', data: createDriveAsset() }
const textItem: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 99, originalName: 'readme.txt', mimeType: 'text/plain' }) }

describe('보관함 항목', () => {
    test('폴더와 파일의 ID 를 모두 문자열로 준다', () => {
        expect([folderItem, imageItem].map(getItemId)).toEqual(['folder-1', '42'])
    })

    test('폴더 이름과 파일의 원래 이름을 준다', () => {
        expect([folderItem, imageItem].map(getItemName)).toEqual(['Documents', 'photo.jpg'])
    })

    test('이미지 파일만 이미지로 본다', () => {
        expect([folderItem, imageItem, textItem].map(isImageAsset)).toEqual([false, true, false])
    })
})

describe('고른 항목', () => {
    const selection = { assetIds: [1, 2, 3], folderIds: ['a', 'b', 'c'] }

    test('폴더와 파일의 ID 를 나눈다', () => {
        expect(toDriveSelection([imageItem, folderItem, textItem])).toEqual({ assetIds: [42, 99], folderIds: ['folder-1'] })
    })

    test('폴더를 먼저 담고 폴더와 파일을 합쳐 상한까지 나눈다', () => {
        expect(splitDriveSelection(selection, 2)).toEqual([
            { assetIds: [], folderIds: ['a', 'b'] },
            { assetIds: [1], folderIds: ['c'] },
            { assetIds: [2, 3], folderIds: [] },
        ])
    })

    test('상한 안이면 한 번에 보내고 비었으면 보낼 것이 없다', () => {
        expect(splitDriveSelection(selection, 6)).toEqual([selection])
        expect(splitDriveSelection({ assetIds: [], folderIds: [] }, 6)).toEqual([])
    })
})
