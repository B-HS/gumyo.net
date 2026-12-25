import { beforeEach, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { DriveItem } from '@entities/drive/drive.type'
import { FileList } from '@features/storage/file-list/file-list'
import { FileListSkeleton } from '@features/storage/file-list/file-list-skeleton'
import { focusDriveItem } from '@features/storage/item-press/focus-item'
import type { ItemViewProps } from '@features/storage/item-view/item-view.type'
import { formatLocalDate, formatLocalDateTime } from '@shared/lib/date'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'

const UPDATED_AT = '2026-12-24T03:04:00.000Z'
const FOLDER: DriveItem = { kind: 'folder', data: createDriveFolder({ id: 'folder-1', name: 'Documents' }) }
const FILE: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1, originalName: 'photo.jpg', sizeBytes: 0, updatedAt: UPDATED_AT }) }
const FAILED: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 2, originalName: 'failed.zip', uploadStatus: 'failed' }) }

const handleSelect = mock()
const handleOpenFolder = mock()
const handleCloseDetail = mock()

const renderList = (changes: Partial<ItemViewProps> = {}) =>
    render(
        <StorageProviders initialLocale='ko'>
            <FileList
                items={[FOLDER, FILE, FAILED]}
                selectedIds={new Set(['1'])}
                isMobile={false}
                renderMenu={(_, trigger) => trigger}
                readState={() => ({ selectedItems: [], hasDialog: false })}
                getDraggedItems={(item) => [item]}
                canDropInto={() => true}
                onSelect={handleSelect}
                onOpenFolder={handleOpenFolder}
                onOpenDetail={mock()}
                onCloseDetail={handleCloseDetail}
                onPreview={mock()}
                {...changes}
            />
        </StorageProviders>,
    )

const getRow = (name: string) => {
    const row = screen.getAllByRole('listitem').find(({ textContent }) => textContent.startsWith(name))
    if (row === undefined) throw new Error(`${name} 행이 없다`)
    return row
}

beforeEach(() => {
    ;[handleSelect, handleOpenFolder, handleCloseDetail].forEach((handler) => handler.mockClear())
})

test('이름, 크기나 상태, 방문자 시간대의 수정일을 보인다', () => {
    renderList()
    const time = getRow('photo.jpg').querySelector('time')

    expect(getRow('Documents').textContent).toStartWith('Documents-')
    expect(getRow('photo.jpg').textContent).toBe(`photo.jpg0 B${formatLocalDate(UPDATED_AT)}`)
    expect(getRow('failed.zip').textContent).toContain('업로드 실패')
    expect(time?.getAttribute('datetime')).toBe(UPDATED_AT)
    expect(time?.getAttribute('title')).toBe(formatLocalDateTime(UPDATED_AT))
})

test('체크박스는 고른 것을 보이고, 누르면 더하거나 빼며 뺄 때만 상세를 닫는다', () => {
    renderList()
    const selected = screen.getByRole('checkbox', { name: 'photo.jpg 선택' })
    const other = screen.getByRole('checkbox', { name: 'Documents 선택' })

    expect(selected.getAttribute('aria-checked')).toBe('true')
    expect(other.getAttribute('aria-checked')).toBe('false')

    fireEvent.click(other)
    expect(handleCloseDetail).not.toHaveBeenCalled()
    fireEvent.click(selected)

    expect(handleSelect.mock.calls).toEqual([
        [FOLDER, 'toggle'],
        [FILE, 'toggle'],
    ])
    expect(handleCloseDetail.mock.calls).toEqual([[FILE]])
})

test('행을 누르면 더해서 고르고 두 번 누르면 그 폴더 하나를 고른 채 연다', () => {
    renderList()
    const button = within(getRow('Documents')).getByRole('button')
    fireEvent.click(button)
    fireEvent.click(button)

    expect(handleSelect.mock.calls).toEqual([
        [FOLDER, 'toggle'],
        [FOLDER, 'single'],
    ])
    expect(handleOpenFolder.mock.calls).toEqual([['folder-1']])
})

test('메뉴는 체크박스까지 든 행 전체에서 열리고 초점은 행의 버튼이 받는다', () => {
    const renderMenu = mock<ItemViewProps['renderMenu']>((_, trigger) => trigger)
    renderList({ renderMenu })

    expect(renderMenu.mock.calls.map(([item, trigger]) => [item, trigger.type])).toEqual([FOLDER, FILE, FAILED].map((item) => [item, 'li']))
    expect(focusDriveItem('1')).toBe(true)
    expect(document.activeElement).toBe(within(getRow('photo.jpg')).getByRole('button'))
})

test('뼈대는 목록과 같은 머리를 쓰고 불러오는 중이라고 알린다', () => {
    render(
        <StorageProviders initialLocale='ko'>
            <FileListSkeleton count={6} />
        </StorageProviders>,
    )

    expect(screen.getByText('수정일')).toBeDefined()
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeDefined()
})
