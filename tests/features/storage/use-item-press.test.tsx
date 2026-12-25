import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId } from '@entities/drive/drive.util'
import { focusDriveItem } from '@features/storage/item-press/focus-item'
import { selectItems } from '@features/storage/item-press/select-items'
import { useItemPress } from '@features/storage/item-press/use-item-press'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { DOUBLE_CLICK_GAP_MS } from '@features/storage/use-double-click/use-double-click'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'

const FOLDER: DriveItem = { kind: 'folder', data: createDriveFolder({ id: 'folder-1' }) }
const [FIRST, SECOND, THIRD] = [1, 2, 3].map((id): DriveItem => ({ kind: 'asset', data: createDriveAsset({ id }) }))
const ITEMS = [FOLDER, FIRST, SECOND, THIRD]
const WAIT_MARGIN_MS = 50

const handleOpenFolder = mock()
const handlePreview = mock()

const getView = () => selectFolderView(null)(useStorageStore.getState())

const getSelectedIds = () => getView().selectedItems.map(getItemId).toSorted()

type ItemProps = { item: DriveItem; pressMode: 'single' | 'toggle'; isMobile?: boolean }

const Item: FC<ItemProps> = ({ item, pressMode, isMobile = false }) => {
    const id = getItemId(item)
    const { selectedItems } = useStorageStore(selectFolderView(null))
    const { updateFolderView } = useStorageStore.getState()
    const { onClick } = useItemPress({
        pressMode,
        isMobile,
        isFolder: item.kind === 'folder',
        isSelected: selectedItems.includes(item),
        readState: () => ({ selectedItems: getView().selectedItems, hasDialog: useStorageStore.getState().dialog !== null }),
        onSelect: (mode) =>
            updateFolderView(null, { selectedItems: selectItems({ items: ITEMS, selectedItems: getView().selectedItems, item, mode }) }),
        onOpenFolder: handleOpenFolder,
        onOpenDetail: () => updateFolderView(null, { detailItem: item }),
        onCloseDetail: () => {
            if (getView().detailItem === item) updateFolderView(null, { detailItem: null })
        },
        onPreview: handlePreview,
    })

    return <button onClick={onClick}>{id}</button>
}

const renderItems = (props: Omit<ItemProps, 'item'>) =>
    render(
        <>
            {ITEMS.map((item) => (
                <Item key={getItemId(item)} item={item} {...props} />
            ))}
        </>,
    )

const press = (item: DriveItem, init?: MouseEventInit) => fireEvent.click(screen.getByRole('button', { name: getItemId(item) }), init)

const waitForGap = () => act(() => Bun.sleep(DOUBLE_CLICK_GAP_MS + WAIT_MARGIN_MS))

beforeEach(() => {
    useStorageStore.getState().reset()
    handleOpenFolder.mockClear()
    handlePreview.mockClear()
})

describe('격자', () => {
    test('누르면 바로 하나를 고르고, 기다린 뒤에 상세를 연다', async () => {
        renderItems({ pressMode: 'single' })
        press(FIRST)
        await waitForGap()
        press(SECOND)
        expect(getView()).toMatchObject({ selectedItems: [SECOND], detailItem: FIRST })

        await waitForGap()
        expect(getView().detailItem).toBe(SECOND)
    })

    test('기다리는 동안 고른 것이 바뀌면 상세를 열지 않는다', async () => {
        renderItems({ pressMode: 'single' })
        press(FIRST)
        act(() => useStorageStore.getState().updateFolderView(null, { selectedItems: [] }))
        await waitForGap()

        expect(getView().detailItem).toBeNull()
    })

    test('기다리는 동안 창이 열리면 상세를 열지 않는다', async () => {
        renderItems({ pressMode: 'single' })
        press(FIRST)
        act(() => useStorageStore.getState().openDialog({ kind: 'delete', items: [FIRST] }))
        await waitForGap()

        expect(getView().detailItem).toBeNull()
    })

    test('두 번 누르면 폴더는 열고 이미지는 크게 본다. 상세는 열지 않는다', async () => {
        renderItems({ pressMode: 'single' })
        press(FOLDER)
        press(FOLDER)
        expect(handleOpenFolder).toHaveBeenCalledTimes(1)

        press(FIRST)
        press(FIRST)
        expect(handlePreview).toHaveBeenCalledTimes(1)

        await waitForGap()
        expect(getView().detailItem).toBeNull()
    })

    test('Ctrl 이나 Cmd 와 누르면 더하고 뺀다. 상세는 열지 않는다', async () => {
        renderItems({ pressMode: 'single' })
        press(FIRST, { ctrlKey: true })
        press(THIRD, { metaKey: true })
        expect(getSelectedIds()).toEqual(['1', '3'])

        press(FIRST, { ctrlKey: true })
        expect(getSelectedIds()).toEqual(['3'])

        await waitForGap()
        expect(getView().detailItem).toBeNull()
    })

    test('Shift 와 누르면 마지막으로 고른 항목부터 고르고, 다시 눌러도 기준이 같다', () => {
        renderItems({ pressMode: 'single' })
        press(SECOND)
        press(FOLDER, { shiftKey: true })
        expect(getSelectedIds()).toEqual(['1', '2', 'folder-1'])

        press(THIRD, { shiftKey: true })
        expect(getSelectedIds()).toEqual(['2', '3'])
    })

    test('기준이 없으면 Shift 와 눌러도 그 항목만 고른다', () => {
        renderItems({ pressMode: 'single' })
        press(SECOND, { shiftKey: true })

        expect(getSelectedIds()).toEqual(['2'])
    })
})

describe('목록', () => {
    test('누를 때마다 더하고 빼며, 풀리면 그 항목의 상세를 닫는다', async () => {
        renderItems({ pressMode: 'toggle' })
        press(FIRST)
        await waitForGap()
        press(SECOND)
        await waitForGap()
        expect(getSelectedIds()).toEqual(['1', '2'])
        expect(getView().detailItem).toBe(SECOND)

        press(SECOND)
        expect(getView()).toMatchObject({ selectedItems: [FIRST], detailItem: null })

        await waitForGap()
        expect(getView().detailItem).toBeNull()
    })

    test('고른 행을 두 번 누르면 그 항목 하나를 고른 상태로 둔다', async () => {
        renderItems({ pressMode: 'toggle' })
        press(FIRST)
        await waitForGap()
        press(FIRST)
        press(FIRST)

        expect(getView().selectedItems).toEqual([FIRST])
        expect(handlePreview).toHaveBeenCalledTimes(1)
    })
})

describe('좁은 화면', () => {
    test('폴더는 한 번에 열고 고르지 않는다', () => {
        renderItems({ pressMode: 'single', isMobile: true })
        press(FOLDER)

        expect(handleOpenFolder).toHaveBeenCalledTimes(1)
        expect(getSelectedIds()).toEqual([])
    })

    test('파일은 고르고 상세를 바로 연다. 목록에서 풀면 상세를 닫는다', async () => {
        renderItems({ pressMode: 'toggle', isMobile: true })
        press(FIRST)
        expect(getView()).toMatchObject({ selectedItems: [FIRST], detailItem: FIRST })

        await waitForGap()
        press(FIRST)
        expect(getView()).toMatchObject({ selectedItems: [], detailItem: null })
    })
})

describe('focusDriveItem', () => {
    test('같은 항목이 두 곳에 있으면 연 곳으로 초점이 간다', () => {
        render(
            <>
                <button data-drive-place='tree' data-drive-item-id='1'>
                    tree
                </button>
                <button data-drive-place='content' data-drive-item-id='1'>
                    content
                </button>
            </>,
        )

        expect(focusDriveItem('1')).toBe(true)
        expect(document.activeElement?.textContent).toBe('content')
        expect(focusDriveItem('1', 'tree')).toBe(true)
        expect(document.activeElement?.textContent).toBe('tree')
    })

    test('없는 항목이면 false 다', () => {
        expect(focusDriveItem('missing')).toBe(false)
    })
})
