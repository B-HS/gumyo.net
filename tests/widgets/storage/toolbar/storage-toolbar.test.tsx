import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveItem } from '@entities/drive/drive.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'
import { createDriveAsset, createDriveFolder, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ replace: mock() }),
    useSearchParams: () => new URLSearchParams(window.location.search),
}))

const { StorageToolbar } = await import('@widgets/storage/toolbar/storage-toolbar.client')

const FOLDER_ID = 'trips'
const file: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1, folderId: FOLDER_ID }) }
const folder: DriveItem = { kind: 'folder', data: createDriveFolder({ id: 'seoul', parentId: FOLDER_ID }) }

const select = (...selectedItems: DriveItem[]) => act(() => useStorageStore.getState().updateFolderView(FOLDER_ID, { selectedItems }))
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const hasAction = (name: string) => screen.queryByRole('button', { name }) !== null

beforeEach(async () => {
    useStorageStore.getState().reset()
    window.history.replaceState(null, '', `/storage?folder=${FOLDER_ID}`)
    stubHub(() =>
        createDataResponse([
            createDriveFolderContent({ id: 'docs', name: 'Documents' }),
            createDriveFolderContent({ id: FOLDER_ID, parentId: 'docs', name: 'Trips' }),
        ]),
    )
    const Wrapper = createQueryWrapper(new QueryClient())
    render(
        <Wrapper>
            <StorageProviders initialLocale='ko'>
                <StorageToolbar userId='u1' onSelectFiles={mock()} />
            </StorageProviders>
        </Wrapper>,
    )
    await screen.findByRole('button', { name: 'Documents' })
})

afterEach(() => {
    window.history.replaceState(null, '', '/')
    mock.restore()
})

test('경로를 누르면 그 폴더의 주소로 간다', () => {
    press('Documents')

    expect(`${window.location.pathname}${window.location.search}`).toBe('/storage?folder=docs')
})

test('고른 것에 맞는 동작만 보인다', () => {
    expect(hasAction('삭제')).toBe(false)

    select(file)
    expect(['다운로드', '이름 변경', '이동', '삭제'].map(hasAction)).toEqual([true, true, true, true])
    select(folder)
    expect(['다운로드', '이름 변경'].map(hasAction)).toEqual([false, true])
    select(file, folder)
    expect(['다운로드', '이름 변경'].map(hasAction)).toEqual([true, false])
})

test('이름 변경, 이동, 삭제는 고른 것을 창에 넘기고 선택 해제는 고른 것을 비우고 상세를 닫는다', () => {
    select(file)
    press('이름 변경')
    expect(useStorageStore.getState().dialog).toEqual({ kind: 'rename', item: file })

    select(file, folder)
    press('이동')
    expect(useStorageStore.getState().dialog).toEqual({ kind: 'move', items: [file, folder] })
    press('삭제')
    expect(useStorageStore.getState().dialog).toEqual({ kind: 'delete', items: [file, folder] })

    act(() => useStorageStore.getState().updateFolderView(FOLDER_ID, { detailItem: file }))
    press('선택 해제')
    expect(selectFolderView(FOLDER_ID)(useStorageStore.getState())).toMatchObject({ selectedItems: [], detailItem: null })
})

test('폴더 목록 열기는 시트를 연다', () => {
    press('폴더 목록 열기')

    expect(useStorageStore.getState().isTreeSheetOpen).toBe(true)
})
