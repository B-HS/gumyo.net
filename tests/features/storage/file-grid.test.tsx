import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { DriveItem } from '@entities/drive/drive.type'
import { FileGrid } from '@features/storage/file-grid/file-grid'
import { FileGridSkeleton } from '@features/storage/file-grid/file-grid-skeleton'
import { focusDriveItem } from '@features/storage/item-press/focus-item'
import type { ItemViewProps } from '@features/storage/item-view/item-view.type'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'

const THUMBNAIL = 'data:image/png;base64,iVBORw0KGgo='
const FOLDER: DriveItem = { kind: 'folder', data: createDriveFolder({ id: 'folder-1', name: 'Documents' }) }
const IMAGE: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1, originalName: 'photo.jpg', sizeBytes: 1536, thumbnail: THUMBNAIL }) }
const TEXT: DriveItem = {
    kind: 'asset',
    data: createDriveAsset({ id: 2, originalName: 'Makefile', mimeType: 'text/plain', kind: 'document', thumbnail: THUMBNAIL }),
}
const UPLOADING: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 3, originalName: 'uploading.zip', uploadStatus: 'uploading' }) }
const FAILED: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 4, originalName: 'failed.zip', uploadStatus: 'failed' }) }

const handleSelect = mock()
const handleOpenFolder = mock()
const handleOpenDetail = mock()
const handlePreview = mock()

const renderGrid = (changes: Partial<ItemViewProps> = {}) =>
    render(
        <StorageProviders initialLocale='ko'>
            <FileGrid
                items={[FOLDER, IMAGE, TEXT, UPLOADING, FAILED]}
                zoomLevel={3}
                selectedIds={new Set(['1'])}
                isMobile={false}
                renderMenu={(_, trigger) => trigger}
                readState={() => ({ selectedItems: [], hasDialog: false })}
                getDraggedItems={(item) => [item]}
                canDropInto={() => true}
                onSelect={handleSelect}
                onOpenFolder={handleOpenFolder}
                onOpenDetail={handleOpenDetail}
                onCloseDetail={mock()}
                onPreview={handlePreview}
                {...changes}
            />
        </StorageProviders>,
    )

const getCard = (name: RegExp) => screen.getByRole('button', { name })

beforeEach(() => {
    ;[handleSelect, handleOpenFolder, handleOpenDetail, handlePreview].forEach((handler) => handler.mockClear())
})

describe('카드', () => {
    test('크기와 올리기 상태를 보이고 폴더에는 보이지 않는다', () => {
        renderGrid()

        expect(getCard(/^Documents$/)).toBeDefined()
        expect(getCard(/^photo\.jpg ?1\.5 KB$/)).toBeDefined()
        expect(getCard(/^uploading\.zip ?업로드 중$/)).toBeDefined()
        expect(getCard(/^failed\.zip ?업로드 실패$/)).toBeDefined()
    })

    test('고른 것만 눌린 상태이고 초점을 돌려받을 수 있다', () => {
        renderGrid()

        expect(getCard(/photo/).getAttribute('aria-pressed')).toBe('true')
        expect(getCard(/Documents/).getAttribute('aria-pressed')).toBe('false')
        expect(focusDriveItem('folder-1')).toBe(true)
        expect(document.activeElement).toBe(getCard(/Documents/))
    })

    test('이미지만 작은 그림을 보이고, 그림이 실패하면 종류 그림을 보인다', () => {
        renderGrid()
        const image = getCard(/photo/).querySelector('img')
        if (image === null) throw new Error('작은 그림이 없다')

        expect(image.getAttribute('src')).toBe(THUMBNAIL)
        expect(getCard(/Makefile/).querySelector('img')).toBeNull()

        fireEvent.error(image)
        expect(getCard(/photo/).querySelector('img')).toBeNull()
        expect(getCard(/photo/).querySelector('svg')).not.toBeNull()
    })

    test('메뉴를 여는 요소로 카드의 버튼을 넘긴다', () => {
        const renderMenu = mock<ItemViewProps['renderMenu']>((item, trigger) => <div data-testid={`menu-${item.data.id}`}>{trigger}</div>)
        renderGrid({ renderMenu })

        expect(screen.getByTestId('menu-1').firstElementChild).toBe(getCard(/photo/))
    })
})

describe('누르기', () => {
    test('한 번 누르면 하나를 고르고 Shift 는 범위, Ctrl 은 더하기로 고른다', () => {
        renderGrid()
        fireEvent.click(getCard(/Makefile/))
        fireEvent.click(getCard(/failed/), { shiftKey: true })
        fireEvent.click(getCard(/failed/), { ctrlKey: true })

        expect(handleSelect.mock.calls).toEqual([
            [TEXT, 'single'],
            [FAILED, 'range'],
            [FAILED, 'toggle'],
        ])
    })

    test('두 번 누르면 폴더는 열고 이미지는 크게 보이고 다른 파일은 아무것도 열지 않는다', () => {
        renderGrid()
        ;[/Documents/, /photo/, /Makefile/].forEach((name) => {
            fireEvent.click(getCard(name))
            fireEvent.click(getCard(name))
        })

        expect(handleOpenFolder.mock.calls).toEqual([['folder-1']])
        expect(handlePreview.mock.calls).toEqual([[IMAGE.data]])
    })

    test('휴대폰에서는 한 번 눌러 폴더와 상세를 연다', () => {
        renderGrid({ isMobile: true })
        fireEvent.click(getCard(/Documents/))
        fireEvent.click(getCard(/photo/))

        expect(handleOpenFolder.mock.calls).toEqual([['folder-1']])
        expect(handleOpenDetail.mock.calls).toEqual([[IMAGE]])
    })
})

test('뼈대는 불러오는 중이라고 알린다', () => {
    render(
        <StorageProviders initialLocale='ko'>
            <FileGridSkeleton zoomLevel={5} count={8} />
        </StorageProviders>,
    )

    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeDefined()
})
