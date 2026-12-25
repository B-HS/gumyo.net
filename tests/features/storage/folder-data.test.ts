import { describe, expect, test } from 'bun:test'
import type { DriveSortField, DriveSortOrder } from '@entities/drive/drive.type'
import { findSurvivingFolderId, sortFolders } from '@features/storage/folder-data/folder-data'
import { createDriveFolderContent } from '@tests/support/create-drive-item'

describe('sortFolders', () => {
    const FOLDERS = [
        createDriveFolderContent({ id: 'b', name: '나', sizeBytes: 1, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-09T00:00:00Z' }),
        createDriveFolderContent({ id: 'c', name: '다', sizeBytes: 3, createdAt: '2026-12-03T00:00:00Z', updatedAt: '2026-12-07T00:00:00Z' }),
        createDriveFolderContent({ id: 'a', name: '가', sizeBytes: 2, createdAt: '2026-12-02T00:00:00Z', updatedAt: '2026-12-08T00:00:00Z' }),
    ]

    const CASES: [DriveSortField, DriveSortOrder, string][] = [
        ['name', 'asc', 'abc'],
        ['name', 'desc', 'cba'],
        ['size', 'asc', 'abc'],
        ['created', 'desc', 'cab'],
        ['updated', 'asc', 'cab'],
    ]

    test.each(CASES)('%s %s', (sortField, sortOrder, expected) => {
        const sorted = sortFolders(FOLDERS, sortField, sortOrder, 'ko')

        expect(sorted.map(({ id }) => id).join('')).toBe(expected)
    })
})

describe('findSurvivingFolderId', () => {
    const FOLDERS = [
        { id: 'top', parentId: null },
        { id: 'middle', parentId: 'top' },
        { id: 'bottom', parentId: 'middle' },
        { id: 'other', parentId: null },
    ]

    test('지워지지 않았으면 그대로다', () => {
        expect(findSurvivingFolderId(FOLDERS, ['other'], 'bottom')).toBe('bottom')
        expect(findSurvivingFolderId(FOLDERS, ['top'], null)).toBeNull()
    })

    test('지운 폴더의 가장 가까운 남은 상위를 찾는다', () => {
        expect(findSurvivingFolderId(FOLDERS, ['bottom'], 'bottom')).toBe('middle')
        expect(findSurvivingFolderId(FOLDERS, ['middle'], 'bottom')).toBe('top')
        expect(findSurvivingFolderId(FOLDERS, ['bottom', 'top'], 'bottom')).toBeNull()
    })

    test('목록에 없는 폴더를 지웠으면 홈이다', () => {
        expect(findSurvivingFolderId([], ['bottom'], 'bottom')).toBeNull()
        expect(findSurvivingFolderId([], ['other'], 'bottom')).toBe('bottom')
    })
})
