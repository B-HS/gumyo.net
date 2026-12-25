import { expect, test } from 'bun:test'
import { createFolderPickerItems } from '@features/folder-picker/create-folder-picker-items'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'

const FOLDERS = [
    { id: 'a', parentId: null, name: 'A' },
    { id: 'b', parentId: null, name: 'B' },
    { id: 'a1', parentId: 'a', name: 'A1' },
    { id: 'a2', parentId: 'a1', name: 'A2' },
    { id: 'lost', parentId: 'gone', name: 'Lost' },
].map(createDriveFolder)

const listRows = (movedItems?: Parameters<typeof createFolderPickerItems>[1]['movedItems']) =>
    createFolderPickerItems(FOLDERS, { rootName: '홈', movedItems })
const listDisabledIds = (movedItems: Parameters<typeof listRows>[0]) =>
    listRows(movedItems)
        .filter(({ isDisabled }) => isDisabled)
        .map(({ id }) => id)

test('트리 순서로 놓고 옮기는 폴더의 안쪽과 이미 들어 있는 곳을 막는다', () => {
    expect(listRows().map(({ id, depth }) => [id, depth])).toEqual([
        [null, 0],
        ['a', 1],
        ['a1', 2],
        ['a2', 3],
        ['b', 1],
        ['lost', 1],
    ])
    expect(listDisabledIds([])).toEqual([])
    expect(listDisabledIds([{ kind: 'folder', data: FOLDERS[2] }])).toEqual(['a', 'a1', 'a2'])
    expect(listDisabledIds([{ kind: 'asset', data: createDriveAsset({ folderId: 'b' }) }])).toEqual(['b'])
    expect(
        listDisabledIds([
            { kind: 'asset', data: createDriveAsset({ folderId: 'b' }) },
            { kind: 'asset', data: createDriveAsset({ folderId: null }) },
        ]),
    ).toEqual([])
})

test('5단 폴더의 가운데를 옮기면 그 아래와 지금 있는 곳만 막는다', () => {
    const folders = ['1', '2', '3', '4', '5'].map((id, index) => createDriveFolder({ id, parentId: index === 0 ? null : String(index), name: id }))
    const items = createFolderPickerItems(folders, { rootName: '홈', movedItems: [{ kind: 'folder', data: folders[2] }] })

    expect(items.map(({ id, depth, isDisabled }) => [id, depth, isDisabled])).toEqual([
        [null, 0, false],
        ['1', 1, false],
        ['2', 2, true],
        ['3', 3, true],
        ['4', 4, true],
        ['5', 5, true],
    ])
})
