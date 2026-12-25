import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { useStorageStore } from '@features/storage/store/storage-store'
import { QUERY_KEY } from '@shared/query/query-key'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace: mock() }) }))
mockNextIntl(koMessages)

const { ImagePreviewDialog } = await import('@widgets/storage/file-detail/image-preview-dialog.client')

const ORIGINAL_URL = 'https://files.test/photo.jpg'
const asset = createDriveAsset({ thumbnail: 'data:image/png;base64,iVBORw0KGgo=' })
const detail = { ...asset, fileHash: 'hash', url: ORIGINAL_URL, accessCount: 1, lastViewedAt: null }

const openPreview = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <>
            <button type='button' data-drive-place='content' data-drive-item-id={String(asset.id)}>
                카드
            </button>
            <ImagePreviewDialog userId='u1' />
        </>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    act(() => useStorageStore.getState().openDialog({ kind: 'preview', asset }))
    return queryClient
}

const listSources = () => [...screen.getByRole('dialog').querySelectorAll('img')].map(({ src }) => src)

beforeEach(() => useStorageStore.getState().reset())

afterEach(() => {
    mock.restore()
})

test('썸네일을 먼저 보이고 사용자별 상세 조회의 원본으로 바꾼다', async () => {
    const calls = stubHub(() => createDataResponse(detail))
    const queryClient = openPreview()

    expect(screen.getByRole('dialog', { name: 'photo.jpg' })).toBeDefined()
    expect(listSources()).toEqual([asset.thumbnail ?? ''])
    await waitFor(() => expect(listSources()).toContain(ORIGINAL_URL))
    expect(calls.map(({ path }) => path)).toEqual(['/api/drive/assets/42'])
    expect(queryClient.getQueryData<typeof detail>(QUERY_KEY.DRIVE.ASSET_DETAIL('u1', 42))?.url).toBe(ORIGINAL_URL)
})

test('원본을 받지 못하면 문구를 보인다', async () => {
    stubHub(() => createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', 'x'))
    openPreview()

    expect(await screen.findByRole('img', { name: 'photo.jpg, 이미지를 불러올 수 없습니다' })).toBeDefined()
})

test('Esc 로 닫으면 그 카드로 초점이 돌아간다', async () => {
    stubHub(() => createDataResponse(detail))
    openPreview()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(useStorageStore.getState().dialog).toBeNull()
    expect(document.activeElement?.textContent).toBe('카드')
})
