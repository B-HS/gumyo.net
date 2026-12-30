import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { sessionQueryOptions } from '@entities/auth/session.query'
import type { DriveItem } from '@entities/drive/drive.type'
import { type DrivePlace, selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import * as downloadInFrameModule from '@shared/lib/download-in-frame'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const downloadInFrame = mock()

mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ replace: mock() }),
    useSearchParams: () => new URLSearchParams('folder=parent'),
}))
mock.module('@shared/lib/download-in-frame', () => ({ ...downloadInFrameModule, downloadInFrame }))
mockNextIntl(koMessages)

const { DriveItemMenu } = await import('@widgets/storage/item-menu/drive-item-menu.client')

const FOLDER_ID = 'parent'
const image: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1 }) }
const text: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 2, mimeType: 'text/plain', kind: 'document' }) }
const folder: DriveItem = { kind: 'folder', data: createDriveFolder() }

const select = (...selectedItems: DriveItem[]) => useStorageStore.getState().updateFolderView(FOLDER_ID, { selectedItems })
const readSelected = () => selectFolderView(FOLDER_ID)(useStorageStore.getState()).selectedItems
const listActions = () => screen.getAllByRole('menuitem').map(({ textContent }) => textContent)

const ADMIN = { id: 'u1', name: '김하늘', email: 'sky@example.com', image: null, role: 'admin' }

const openMenu = (item: DriveItem, place?: DrivePlace, queryClient = new QueryClient()) => {
    render(
        <DriveItemMenu userId='u1' item={item} place={place}>
            <button type='button'>항목</button>
        </DriveItemMenu>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    fireEvent.contextMenu(screen.getByRole('button', { name: '항목' }))
}

const press = (name: string) => fireEvent.click(screen.getByRole('menuitem', { name }))

beforeEach(() => {
    useStorageStore.getState().reset()
    downloadInFrame.mockClear()
})

afterEach(() => {
    mock.restore()
})

describe('메뉴의 항목', () => {
    test.each<[string, DriveItem, string[]]>([
        ['이미지', image, ['이름 변경', '다운로드', '미리보기', '이동', '삭제']],
        ['다른 파일', text, ['이름 변경', '다운로드', '이동', '삭제']],
        ['폴더', folder, ['이름 변경', '이동', '삭제']],
    ])('%s', (_name, item, actions) => {
        openMenu(item)

        expect(listActions()).toEqual(actions)
    })

    test('여러 개를 골랐으면 이름 변경과 미리보기가 없다', () => {
        select(image, folder)
        openMenu(image)

        expect(listActions()).toEqual(['다운로드', '이동', '삭제'])
    })

    test.each<[string, DriveItem, string[]]>([
        ['파일은 보낸다', text, ['이름 변경', '다운로드', '이동', '메모로 보내기', '삭제']],
        ['폴더는 보내지 않는다', folder, ['이름 변경', '이동', '삭제']],
    ])('메모 앱을 쓰는 사람은 메모로 보낸다: %s', (_name, item, actions) => {
        const queryClient = new QueryClient()
        queryClient.setQueryData(sessionQueryOptions().queryKey, { user: ADMIN, permissions: {} })
        openMenu(item, 'content', queryClient)

        expect(listActions()).toEqual(actions)
    })
})

describe('듣는 대상', () => {
    test('고른 항목 위에서 열면 고른 것 전체를 지운다', () => {
        select(image, text, folder)
        openMenu(text)
        press('삭제')

        expect(useStorageStore.getState().dialog).toEqual({ kind: 'delete', items: [image, text, folder], place: 'content' })
        expect(readSelected()).toEqual([image, text, folder])
    })

    test('고르지 않은 항목 위에서 열면 그 항목을 고르고 하나만 지운다', () => {
        select(image, folder)
        openMenu(text)
        expect(readSelected()).toEqual([text])

        press('삭제')
        expect(useStorageStore.getState().dialog).toEqual({ kind: 'delete', items: [text], place: 'content' })
    })

    test('트리에서 열면 고른 것을 그대로 두고 누른 줄 하나에만 듣는다', () => {
        select(image, text)
        openMenu(image, 'tree')
        press('이동')

        expect(useStorageStore.getState().dialog).toEqual({ kind: 'move', items: [image], place: 'tree' })
        expect(readSelected()).toEqual([image, text])
    })

    test('여러 개로 연 뒤 고름을 바꿔 다시 열면 새로 고른 것에 듣는다', async () => {
        select(image, text)
        openMenu(image)
        fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())

        select(image)
        fireEvent.contextMenu(screen.getByRole('button', { name: '항목' }))
        press('이름 변경')
        expect(useStorageStore.getState().dialog).toEqual({ kind: 'rename', item: image, place: 'content' })
    })
})

test('미리보기는 누른 이미지를 크게 보는 창을 연다', () => {
    openMenu(image)
    press('미리보기')

    expect(useStorageStore.getState().dialog).toEqual({ kind: 'preview', asset: image.data, place: 'content' })
})

test('다운로드는 고른 파일을 모두 받는다', async () => {
    stubHub(({ path }) => createDataResponse({ url: `https://files.test${path}`, name: 'a', expiresAt: null }))
    select(image, text)
    openMenu(image)
    press('다운로드')

    await waitFor(() => expect(downloadInFrame).toHaveBeenCalledTimes(2))
})
