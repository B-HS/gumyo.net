import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveAsset, DriveItem } from '@entities/drive/drive.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ replace }),
    useSearchParams: () => new URLSearchParams('folder=parent'),
}))
mockNextIntl(koMessages)
const { showSuccess, showError } = setUpFakeToast()

const { FileDetail } = await import('@widgets/storage/file-detail/file-detail.client')

const FOLDER_ID = 'parent'
const TEXT = createDriveAsset({ id: 7, originalName: 'a.txt', mimeType: 'text/plain', kind: 'document' })
const PUBLISHED: DriveAsset = { ...TEXT, isPublic: true, publicUrl: 'https://files.test/a.txt' }

const toItem = (data: DriveAsset): DriveItem => ({ kind: 'asset', data })
const readView = () => selectFolderView(FOLDER_ID)(useStorageStore.getState())

const renderDetail = (asset: DriveAsset) => {
    useStorageStore.getState().updateFolderView(FOLDER_ID, { selectedItems: [toItem(asset)], detailItem: toItem(asset) })
    render(
        <>
            <button type='button' data-drive-place='content' data-drive-item-id={String(asset.id)}>
                카드
            </button>
            <FileDetail userId='u1' />
        </>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
}

const setSheet = (isSheet: boolean) =>
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: () => ({ matches: isSheet, addEventListener: () => undefined, removeEventListener: () => undefined }),
    })

beforeEach(() => {
    useStorageStore.getState().reset()
    replace.mockClear()
    setSheet(false)
})

afterEach(() => {
    mock.restore()
})

test('공개 전환이 끝날 때까지 잠그고 돌려받은 파일로 바꾼다', async () => {
    const answer = Promise.withResolvers<Response>()
    const calls = stubHub(() => answer.promise)
    renderDetail(TEXT)

    const toggle = screen.getByRole('switch', { name: '공개 전환' })
    fireEvent.click(toggle)
    fireEvent.click(toggle)
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toMatchObject({ method: 'PATCH', path: '/api/drive/assets/7', body: { isPublic: true } })
    expect(toggle.hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('status')).toBeDefined()

    await act(async () => answer.resolve(createDataResponse(PUBLISHED)))
    await waitFor(() => expect(toggle.hasAttribute('disabled')).toBe(false))
    expect(readView()).toMatchObject({ detailItem: toItem(PUBLISHED), selectedItems: [toItem(PUBLISHED)] })
    expect(screen.getByRole('button', { name: '링크 복사' })).toBeDefined()
    expect(showSuccess.mock.calls).toEqual([['공개 설정이 변경되었습니다.']])
})

test('너무 커서 공개하지 못하면 이유를 알리고 비공개로 남는다', async () => {
    stubHub(() => createErrorResponse(413, 'DRIVE_FILE_TOO_LARGE', 'x'))
    renderDetail(TEXT)
    fireEvent.click(screen.getByRole('switch'))

    await waitFor(() => expect(showError.mock.calls).toEqual([['100MB 가 넘는 파일은 공개할 수 없습니다.']]))
    expect(readView().detailItem).toEqual(toItem(TEXT))
    await waitFor(() => expect(screen.getByRole('switch').hasAttribute('disabled')).toBe(false))
})

test('로그인이 끝났으면 로그인으로 보낸다', async () => {
    stubHub(() => createErrorResponse(401, 'UNAUTHORIZED', 'x'))
    renderDetail(createDriveAsset())

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1))
})

test('그림이 아니면 상세를 조회하지 않는다', () => {
    const calls = stubHub(() => createDataResponse(null))
    renderDetail(TEXT)

    expect(calls).toEqual([])
})

test.each([
    ['넓은 화면의 칸', 'complementary', false],
    ['좁은 화면의 시트', 'dialog', true],
] as const)('%s 을 닫으면 고른 것을 남기고 그 카드로 초점이 돌아간다', async (_name, role, isSheet) => {
    setSheet(isSheet)
    renderDetail(TEXT)
    expect(screen.getByRole(role, { name: '상세 정보' })).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: '닫기' }))

    await waitFor(() => expect(document.activeElement?.textContent).toBe('카드'))
    expect(screen.queryByRole(role)).toBeNull()
    expect(readView()).toMatchObject({ detailItem: null, selectedItems: [toItem(TEXT)] })
})
