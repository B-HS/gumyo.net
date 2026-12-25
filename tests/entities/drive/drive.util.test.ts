import { describe, expect, test } from 'bun:test'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId, getItemName, isImageAsset } from '@entities/drive/drive.util'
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
