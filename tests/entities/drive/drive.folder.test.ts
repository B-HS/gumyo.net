import { describe, expect, test } from 'bun:test'
import { getFolderPath, listChildFolders, listFolderAndDescendantIds, sumFolderContents } from '@entities/drive/drive.folder'
import { createDriveFolderContent } from '@tests/support/create-drive-item'

const createFolder = (id: string, parentId: string | null, assetCount = 0, sizeBytes = 0) =>
    createDriveFolderContent({ id, parentId, assetCount, sizeBytes })

const DEEP = [
    createFolder('e', 'd', 5, 50),
    createFolder('d', 'c', 4, 40),
    createFolder('c', 'b', 3, 30),
    createFolder('b', 'a', 2, 20),
    createFolder('a', null, 1, 10),
    createFolder('other', null, 9, 90),
]
const ORPHANED = [createFolder('orphan', 'missing', 1, 10), createFolder('child', 'orphan', 2, 20)]
const CIRCULAR = [createFolder('x', 'y', 1, 10), createFolder('y', 'x', 2, 20)]

const toIds = (folders: readonly { id: string }[]) => folders.map(({ id }) => id)

describe('listChildFolders', () => {
    test('바로 아래 폴더만 받은 순서로 준다', () => {
        expect(toIds(listChildFolders(DEEP, null))).toEqual(['a', 'other'])
        expect(toIds(listChildFolders(DEEP, 'a'))).toEqual(['b'])
        expect(listChildFolders(DEEP, 'e')).toEqual([])
    })

    test('부모가 목록에 없는 폴더는 홈에 둔다', () => {
        expect(toIds(listChildFolders([...DEEP, ...ORPHANED], null))).toEqual(['a', 'other', 'orphan'])
    })
})

describe('getFolderPath', () => {
    test('홈 아래부터 그 폴더까지 준다', () => {
        expect(toIds(getFolderPath(DEEP, 'e'))).toEqual(['a', 'b', 'c', 'd', 'e'])
        expect(toIds(getFolderPath(ORPHANED, 'child'))).toEqual(['orphan', 'child'])
    })

    test('홈과 없는 폴더는 비어 있다', () => {
        expect([getFolderPath(DEEP, null), getFolderPath(DEEP, 'missing')]).toEqual([[], []])
    })

    test('서로 물린 폴더에서도 끝난다', () => {
        expect(toIds(getFolderPath(CIRCULAR, 'x'))).toEqual(['y', 'x'])
    })
})

describe('하위 폴더', () => {
    test('자신과 모든 하위 폴더의 ID 를 준다', () => {
        expect(listFolderAndDescendantIds(DEEP, 'c')).toEqual(['c', 'd', 'e'])
        expect(listFolderAndDescendantIds(CIRCULAR, 'x')).toEqual(['x', 'y'])
    })

    test('하위까지 더하고, 상위와 하위를 함께 골라도 한 번만 센다', () => {
        expect(sumFolderContents(DEEP, ['a'])).toEqual({ folderCount: 5, assetCount: 15, sizeBytes: 150 })
        expect(sumFolderContents(DEEP, ['d', 'a', 'e'])).toEqual({ folderCount: 5, assetCount: 15, sizeBytes: 150 })
        expect(sumFolderContents(CIRCULAR, ['x'])).toEqual({ folderCount: 2, assetCount: 3, sizeBytes: 30 })
    })

    test('고른 폴더가 없거나 목록에 없으면 0 이다', () => {
        expect(sumFolderContents(DEEP, [])).toEqual({ folderCount: 0, assetCount: 0, sizeBytes: 0 })
        expect(sumFolderContents(DEEP, ['missing'])).toEqual({ folderCount: 0, assetCount: 0, sizeBytes: 0 })
    })
})
