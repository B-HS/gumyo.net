import { describe, expect, test } from 'bun:test'
import { hashKey } from '@tanstack/react-query'
import { assetListQueryOptions } from '@entities/drive/drive.query'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { createContentQuery, createTreeFilesQuery } from '@widgets/storage/workspace-data/drive-list-query'
import { createFolderHref, parseFolderParam } from '@widgets/storage/workspace-data/folder-href'

describe('조회 조건', () => {
    test('화면의 처음 상태로 만든 조건이 서버가 첫 쪽을 읽는 조건과 같다', () => {
        const { sortField, sortOrder, kindFilter, folderView } = useStorageStore.getInitialState()
        const { page } = selectFolderView(null)({ folderView })
        const onServer = createContentQuery({ folderId: null, page: 1, sortField: 'created', sortOrder: 'desc', kind: null })
        const inBrowser = createContentQuery({ folderId: null, page, sortField, sortOrder, kind: kindFilter })

        expect(onServer).toEqual({ folderId: 'root', page: 1, limit: 20, sort: 'created', order: 'desc' })
        expect(hashKey(assetListQueryOptions('u1', inBrowser).queryKey)).toBe(hashKey(assetListQueryOptions('u1', onServer).queryKey))
    })

    test('고른 종류는 조건에 들어간다', () => {
        expect(createContentQuery({ folderId: 'f1', page: 2, sortField: 'size', sortOrder: 'asc', kind: 'video' })).toEqual({
            folderId: 'f1',
            page: 2,
            limit: 20,
            sort: 'size',
            order: 'asc',
            kind: 'video',
        })
    })

    test('트리의 파일은 이름순으로 100개까지 썸네일 없이 읽는다', () => {
        const rest = { limit: 100, sort: 'name', order: 'asc', thumbnail: false } as const
        expect([createTreeFilesQuery(null), createTreeFilesQuery('f1')]).toEqual([
            { folderId: 'root', ...rest },
            { folderId: 'f1', ...rest },
        ])
    })
})

describe('폴더의 주소', () => {
    test('홈은 쿼리가 없고 폴더는 folder 에 담는다', () => {
        expect([createFolderHref(null), createFolderHref('folder-1')]).toEqual(['/storage', '/storage?folder=folder-1'])
    })

    test.each([
        ['folder-1', 'folder-1'],
        [['folder-1', 'folder-2'], 'folder-1'],
        ['..', null],
        ['a'.repeat(37), null],
        ['', null],
        [null, null],
        [undefined, null],
    ])('%p 는 %p 로 읽는다', (value, folderId) => {
        expect(parseFolderParam(value)).toBe(folderId)
    })
})
