import { describe, expect, test } from 'bun:test'
import {
    countPagesByFolder,
    createFolderRows,
    createLastPosition,
    findFolderOf,
    groupFoldersByParent,
    listWayUp,
    resolveTreeKey,
} from '@entities/memo/page/page-tree'
import { createMemoFolder, createMemoPage, createMemoPageMap } from '@tests/support/create-memo-page'

const pages = createMemoPageMap(
    createMemoFolder({ id: 'notes', systemName: 'notes', position: 'a0' }),
    createMemoFolder({ id: 'work', position: 'a2' }),
    createMemoFolder({ id: 'home', position: 'a1' }),
    createMemoFolder({ id: 'meetings', parentId: 'work', position: 'a0' }),
    createMemoFolder({ id: 'deleted', position: 'a3', trashedAt: '2026-12-29T00:00:00.000Z', trashRootId: 'deleted' }),
    createMemoFolder({ id: 'orphan', parentId: 'deleted', position: 'a9' }),
    createMemoPage({ id: 'weekly', parentId: 'meetings' }),
    createMemoPage({ id: 'agenda', parentId: 'weekly' }),
    createMemoPage({ id: 'old', parentId: 'work', archivedAt: '2026-12-29T00:00:00.000Z' }),
)
const groups = groupFoldersByParent(pages)

describe('folder rows', () => {
    test('list the open folders in the order of their places and keep a folder reachable whose parent is gone', () => {
        const rows = createFolderRows(groups, (id) => id === 'work')

        expect(rows.map(({ folder, depth }) => [folder.id, depth])).toEqual([
            ['notes', 0],
            ['home', 0],
            ['work', 0],
            ['meetings', 1],
            ['orphan', 0],
        ])
        expect(rows.find(({ folder }) => folder.id === 'work')).toMatchObject({ hasChildren: true, isExpanded: true, position: 3, siblingCount: 4 })
    })

    test('leave out what is in a closed folder', () => {
        expect(createFolderRows(groups, () => false).map(({ folder }) => folder.id)).toEqual(['notes', 'home', 'work', 'orphan'])
    })
})

test('counts the pages of the folders below as well, without archived ones', () => {
    expect([...countPagesByFolder(pages)].toSorted()).toEqual([
        ['meetings', 2],
        ['work', 2],
    ])
})

test('finds the folder of a page that is inside another page', () => {
    expect(findFolderOf(pages, createMemoPage({ id: 'agenda', parentId: 'weekly' }))?.id).toBe('meetings')
})

test('stops at a circle in the tree', () => {
    const circle = createMemoPageMap(createMemoPage({ id: 'one', parentId: 'two' }), createMemoPage({ id: 'two', parentId: 'one' }))

    expect(listWayUp(circle, 'one').map(({ id }) => id)).toEqual(['one', 'two'])
})

test('creates the last place among the neighbors', () => {
    expect(createLastPosition(pages, null)).toBe('a4')
    expect(createLastPosition(pages, 'notes')).toBe('a0')
})

describe('resolveTreeKey', () => {
    const rows = createFolderRows(groups, (id) => id === 'work')

    test.each([
        ['notes', 'ArrowDown', { type: 'focus', folderId: 'home' }],
        ['home', 'ArrowUp', { type: 'focus', folderId: 'notes' }],
        ['notes', 'ArrowUp', null],
        ['work', 'ArrowRight', { type: 'focus', folderId: 'meetings' }],
        ['work', 'ArrowLeft', { type: 'toggle', folderId: 'work' }],
        ['meetings', 'ArrowLeft', { type: 'focus', folderId: 'work' }],
        ['home', 'ArrowRight', null],
        ['home', 'End', { type: 'focus', folderId: 'orphan' }],
        ['orphan', 'Home', { type: 'focus', folderId: 'notes' }],
        ['home', 'a', null],
    ] as const)('%s with %s', (folderId, key, action) => {
        expect(resolveTreeKey(rows, folderId, key)).toEqual(action)
    })
})
