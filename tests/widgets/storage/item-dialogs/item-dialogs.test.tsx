import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { folderTreeQueryOptions } from '@entities/drive/drive.query'
import type { DriveItem } from '@entities/drive/drive.type'
import { type DrivePlace, selectFolderView, type StorageDialog, useStorageStore } from '@features/storage/store/storage-store'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolder, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace: mock() }), useSearchParams: () => new URLSearchParams() }))
mockNextIntl(koMessages)

const { showError } = setUpFakeToast()
const { ItemDialogs } = await import('@widgets/storage/item-dialogs/item-dialogs.client')

const PLACES = ['content', 'tree'] as const
const folders = [
    createDriveFolderContent({ id: 'top', name: '상위', assetCount: 2 }),
    createDriveFolderContent({ id: 'below', name: '하위', parentId: 'top', assetCount: 3 }),
]
const [top] = folders
const topFolder: DriveItem = { kind: 'folder', data: top }
const photo: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1 }) }

const open = (dialog: StorageDialog) => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(folderTreeQueryOptions('u1').queryKey, folders)
    render(
        <>
            {PLACES.flatMap((place) =>
                [DRIVE_ROOT_FOLDER_ID, 'top', '1'].map((id) => (
                    <button key={`${place}-${id}`} type='button' data-testid={`${place}-${id}`} data-drive-place={place} data-drive-item-id={id} />
                )),
            )}
            <ItemDialogs userId='u1' />
        </>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    act(() => useStorageStore.getState().openDialog(dialog))
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const type = (name: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value: name } })
const expectFocus = (testId: string) => waitFor(() => expect(document.activeElement?.getAttribute('data-testid')).toBe(testId))

beforeEach(() => {
    useStorageStore.getState().reset()
})

afterEach(() => {
    mock.restore()
})

describe('새 폴더', () => {
    test('지금 폴더 안에 만들고 그 폴더를 펼친다', async () => {
        const calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? createDriveFolder({ id: 'new', parentId: 'top' }) : folders))
        open({ kind: 'create-folder', parentId: 'top' })
        type(' 새것 ')
        press('저장')

        await waitFor(() => expect(useStorageStore.getState().dialog).toBeNull())
        expect(calls[0].body).toEqual({ name: '새것', parentId: 'top' })
        expect(useStorageStore.getState().expandedFolderIds).toEqual(['top'])
    })

    test('같은 이름이 있으면 이유를 알리고 입력을 둔다', async () => {
        stubHub(() => createErrorResponse(409, 'DRIVE_FOLDER_NAME_DUPLICATE', 'x'))
        open({ kind: 'create-folder', parentId: null })
        type('상위')
        press('저장')

        await waitFor(() => expect(showError.mock.calls).toEqual([['같은 이름의 폴더가 이미 있습니다.']]))
        expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('상위')
    })
})

describe('이름 변경', () => {
    test('돌려받은 항목으로 고른 것과 상세를 바꾼다', async () => {
        const renamed = createDriveAsset({ id: 1, originalName: 'new.jpg' })
        const calls = stubHub(() => createDataResponse(renamed))
        useStorageStore.getState().updateFolderView(null, { selectedItems: [photo], detailItem: photo })
        open({ kind: 'rename', item: photo, place: 'content' })

        const input = screen.getByRole<HTMLInputElement>('textbox')
        expect([input.value, input.selectionStart, input.selectionEnd]).toEqual(['photo.jpg', 0, 'photo.jpg'.length])
        type('new.jpg')
        press('저장')

        await expectFocus('content-1')
        const item = { kind: 'asset', data: renamed }
        expect(calls[0].body).toEqual({ originalName: 'new.jpg' })
        expect(selectFolderView(null)(useStorageStore.getState())).toMatchObject({ selectedItems: [item], detailItem: item })
    })

    test('공백만 넣으면 보내지 않는다', () => {
        const calls = stubHub(() => createDataResponse(null))
        open({ kind: 'rename', item: photo })
        type('   ')
        fireEvent.submit(screen.getByRole('textbox'))

        expect(calls).toEqual([])
    })
})

describe('쓸 수 없는 이름', () => {
    test.each([
        ['새 폴더', { kind: 'create-folder', parentId: null }],
        ['이름 변경', { kind: 'rename', item: photo }],
    ] as const)('%s 에서 보내지 않고 입력 아래에 알린다', async (_name, dialog) => {
        const calls = stubHub(() => createDataResponse(null))
        open(dialog)
        type(' .. ')
        press('저장')
        expect(await screen.findByText('쓸 수 없는 이름입니다.')).toBeDefined()

        type('가'.repeat(256))
        expect(screen.queryByText('쓸 수 없는 이름입니다.')).toBeNull()
        press('저장')
        expect(await screen.findByText('이름은 255자까지 쓸 수 있습니다.')).toBeDefined()
        expect(calls).toEqual([])
    })
})

describe('이동', () => {
    test('고른 폴더로 옮기고 닫는다', async () => {
        const calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? { done: [{ kind: 'asset', id: 1 }], failed: [] } : folders))
        open({ kind: 'move', items: [photo], place: 'content' })
        fireEvent.click(screen.getByRole('treeitem', { name: '하위' }))
        press('이동')

        await expectFocus('content-root')
        expect(calls[0].body).toEqual({ assetIds: [1], folderIds: [], targetFolderId: 'below' })
        expect(useStorageStore.getState().dialog).toBeNull()
    })

    test('하나도 옮기지 못하면 열어 둔다', async () => {
        stubHub(({ method }) => (method === 'POST' ? createErrorResponse(500, 'INTERNAL_ERROR', 'x') : createDataResponse(folders)))
        open({ kind: 'move', items: [photo] })
        fireEvent.click(screen.getByRole('treeitem', { name: '하위' }))
        press('이동')

        await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
        expect(useStorageStore.getState().dialog).not.toBeNull()
    })
})

describe('삭제', () => {
    test.each<[string, readonly DriveItem[], string, string]>([
        ['파일', [photo], '파일 삭제', '“photo.jpg” 파일을 삭제합니다. 삭제한 뒤에는 되돌릴 수 없습니다.'],
        ['폴더', [topFolder], '폴더 삭제', '“상위” 폴더를 삭제합니다. 안에 든 파일 5개도 함께 삭제됩니다. 삭제한 뒤에는 되돌릴 수 없습니다.'],
        [
            '여러 개',
            [topFolder, photo],
            '항목 삭제',
            '항목 2개를 삭제합니다. 폴더 안에 든 파일 5개도 함께 삭제됩니다. 삭제한 뒤에는 되돌릴 수 없습니다.',
        ],
    ])('%s의 안내', (_name, items, title, description) => {
        open({ kind: 'delete', items })

        expect(screen.getByRole('alertdialog', { name: title }).textContent).toContain(description)
    })

    test('취소하면 아무것도 지우지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(null))
        open({ kind: 'delete', items: [photo], place: 'content' })
        press('취소')

        await expectFocus('content-1')
        expect(calls).toEqual([])
    })

    test('누르면 바로 닫히고 고른 것만 지운다', async () => {
        const calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? { done: [{ kind: 'folder', id: 'top' }], failed: [] } : []))
        open({ kind: 'delete', items: [topFolder], place: 'tree' })
        press('삭제')

        expect(useStorageStore.getState().dialog).toBeNull()
        await expectFocus('tree-root')
        await waitFor(() => expect(calls[0]?.body).toEqual({ assetIds: [], folderIds: ['top'] }))
    })
})

test.each<DrivePlace>(['content', 'tree'])('%s 에서 연 창을 닫으면 그곳의 항목으로 초점이 돌아온다', async (place) => {
    stubHub(() => createDataResponse(folders))
    open({ kind: 'move', items: [topFolder], place })
    press('취소')

    await expectFocus(`${place}-top`)
})
