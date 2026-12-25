import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { FolderTree, type FolderTreeProps } from '@features/storage/folder-tree/folder-tree'
import { FolderTreeRow, type FolderTreeRowProps } from '@features/storage/folder-tree/folder-tree-row'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'
import { createDriveFolder } from '@tests/support/create-drive-item'

const FOLDER = createDriveFolder({ id: 'folder-1', name: 'Documents' })

const handleOpen = mock()
const handleExpandedChange = mock()

const pressRow = (changes: Partial<FolderTreeRowProps> = {}, times = 1) => {
    render(
        <FolderTreeRow
            folder={FOLDER}
            depth={0}
            isExpanded={false}
            isCurrent={false}
            isMobile={false}
            canDrop
            renderMenu={(_, trigger) => trigger}
            onOpen={handleOpen}
            onExpandedChange={handleExpandedChange}
            {...changes}
        />,
    )
    Array.from({ length: times }).forEach(() => fireEvent.click(screen.getByRole('button', { name: 'Documents' })))
}

const renderTree = (changes: Partial<FolderTreeProps> = {}) =>
    render(
        <StorageProviders initialLocale='ko'>
            <FolderTree isHomeCurrent canDropHome onOpenHome={mock()} onCreateFolder={mock()} {...changes} />
        </StorageProviders>,
    )

beforeEach(() => {
    handleOpen.mockClear()
    handleExpandedChange.mockClear()
})

describe('넓은 화면의 폴더 줄', () => {
    test.each([
        [false, true],
        [true, false],
    ])('한 번 누르면 펼침만 바꾼다. 펼침 %p', (isExpanded, isNextExpanded) => {
        pressRow({ isExpanded })

        expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe(String(isExpanded))
        expect(handleExpandedChange.mock.calls).toEqual([[isNextExpanded]])
        expect(handleOpen).not.toHaveBeenCalled()
    })

    test('두 번 누르면 연다', () => {
        pressRow({}, 2)

        expect(handleOpen).toHaveBeenCalledTimes(1)
    })
})

describe('휴대폰의 폴더 줄', () => {
    test('한 번 누르면 펼치고 연다. 이미 펼쳐져 있어도 접지 않는다', () => {
        pressRow({ isMobile: true, isExpanded: true })

        expect(handleExpandedChange.mock.calls).toEqual([[true]])
        expect(handleOpen).toHaveBeenCalledTimes(1)
    })

    test('열려 있는 폴더를 누르면 펼침만 바꾼다', () => {
        pressRow({ isMobile: true, isExpanded: true, isCurrent: true })

        expect(screen.getByRole('button').getAttribute('aria-current')).toBe('page')
        expect(handleExpandedChange.mock.calls).toEqual([[false]])
        expect(handleOpen).not.toHaveBeenCalled()
    })
})

test('용량을 읽지 못했으면 막대를 그리지 않는다', () => {
    const { unmount } = renderTree()
    expect(screen.queryByRole('progressbar')).toBeNull()
    unmount()

    renderTree({ quota: { used: 0, total: 1000 } })
    expect(screen.getByRole('progressbar', { name: '저장 공간 사용량' })).toBeDefined()
})
