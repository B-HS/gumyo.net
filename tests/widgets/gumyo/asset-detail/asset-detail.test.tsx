import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { DriveAssetDetail } from '@entities/drive/drive.type'
import { createDriveAsset, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({ useRouter: () => ({ replace }) }))

const { AssetDetail } = await import('@widgets/gumyo/asset-detail/asset-detail.client')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const ASSET_ID = 42
const DETAIL_PATH = `/api/drive/assets/${ASSET_ID}`
const DOWNLOAD_URL = 'https://files.test/report.pdf?signature=1'
const FOLDERS = [createDriveFolderContent({ id: 'work', name: '업무' }), createDriveFolderContent({ id: 'year', parentId: 'work', name: '2026' })]

const createDetail = (changes: Partial<DriveAssetDetail> = {}): DriveAssetDetail => ({
    ...createDriveAsset({ id: ASSET_ID, originalName: '보고서.pdf', mimeType: 'application/pdf', kind: 'document', folderId: 'year' }),
    fileHash: 'hash',
    url: 'https://files.test/report.pdf',
    accessCount: 3,
    lastViewedAt: null,
    ...changes,
})

const renderDetail = ({ asset = {}, failure }: { asset?: Partial<DriveAssetDetail>; failure?: Response } = {}) => {
    const store = { asset: createDetail(asset) }
    const calls = stubHub(({ method, path, body }) => {
        if (method !== 'GET' && failure) return failure.clone()
        if (method === 'PATCH') {
            store.asset = { ...store.asset, ...(body as Partial<DriveAssetDetail>) }
            return createDataResponse(store.asset)
        }
        if (method === 'DELETE') return createDataResponse({ id: ASSET_ID })
        if (path.endsWith('/download-url')) return createDataResponse({ url: DOWNLOAD_URL, name: '보고서.pdf', expiresAt: null })
        if (path.startsWith('/api/drive/folders')) return createDataResponse(FOLDERS)
        if (path.startsWith(DETAIL_PATH)) return createDataResponse(store.asset)

        const rows = [41, ASSET_ID, 43].map((id) => createDriveAsset({ id }))
        return Response.json({ success: true, data: rows, pagination: { page: 1, limit: 20, total: 3, totalPages: 1 } })
    })
    render(
        <TooltipProvider>
            <AssetDetail assetId={ASSET_ID} userId='user' listSearch='kind=document' />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const openMenuItem = async (name: string) => {
    fireEvent.keyDown(await screen.findByRole('button', { name: '더보기' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name }))
}

const listChanges = (calls: ReturnType<typeof stubHub>) =>
    calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])

beforeEach(() => {
    mock.restore()
    replace.mockClear()
})
afterEach(() => {
    cleanup()
    for (const frame of document.querySelectorAll('iframe')) frame.remove()
})

test('조회 수에 넣지 않고 읽어 폴더 경로와 이웃을 보인다', async () => {
    const calls = renderDetail()

    expect(await screen.findByText('홈 / 업무 / 2026')).toBeTruthy()
    await waitFor(() =>
        expect(screen.getByRole('link', { name: '다음 항목' }).getAttribute('href')).toBe('/manage/drive/assets/43?list=kind%3Ddocument'),
    )
    expect(calls.filter(({ path }) => path.startsWith(DETAIL_PATH)).map(({ path }) => path)).toEqual([`${DETAIL_PATH}?track=false`])
    expect(calls.some(({ path }) => path.includes('kind=document') && path.includes('thumbnail=false'))).toBe(true)
})

test('Google Drive 에만 있는 그림은 원본을 읽지 않고 작은 그림을 보인다', async () => {
    const thumbnail = 'data:image/webp;base64,AA=='
    renderDetail({ asset: { kind: 'image', mimeType: 'image/png', storageTiers: 'L3', thumbnail } })

    expect((await screen.findByRole('img', { name: '보고서.pdf' })).getAttribute('src')).toBe(thumbnail)
})

test('내려받기 전용 주소를 숨긴 iframe 에서 열고 상세를 다시 읽는다', async () => {
    const calls = renderDetail()
    fireEvent.click(await screen.findByRole('button', { name: '내려받기' }))

    await waitFor(() => expect(document.querySelector('iframe')?.getAttribute('src')).toBe(DOWNLOAD_URL))
    await waitFor(() => expect(calls.filter(({ path }) => path === `${DETAIL_PATH}?track=false`)).toHaveLength(2))
})

test('다 올라가지 않은 파일은 내려받을 수 없고 이유를 보인다', async () => {
    renderDetail({ asset: { uploadStatus: 'uploading' } })

    expect(await screen.findByRole('button', { name: '내려받기' })).toHaveProperty('disabled', true)
    expect(screen.getByText('올리기가 끝나면 내려받을 수 있습니다.')).toBeTruthy()
})

test('이름이 거절되면 이유를 칸 아래에 보이고 창을 닫지 않는다', async () => {
    const calls = renderDetail({ failure: createErrorResponse(400, 'VALIDATION_ERROR', 'Invalid') })
    await openMenuItem('이름 바꾸기')
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByRole('textbox', { name: '파일 이름' }), { target: { value: '""' } })
    fireEvent.click(within(dialog).getByRole('button', { name: '바꾸기' }))

    expect(await within(dialog).findByText('쓸 수 없는 이름입니다.')).toBeTruthy()
    expect(listChanges(calls)).toEqual([['PATCH', DETAIL_PATH, { originalName: '""' }]])
    expect(showError).not.toHaveBeenCalled()
})

test('쓸 수 없는 이름은 보내지 않고 알린다', async () => {
    const calls = renderDetail()
    await openMenuItem('이름 바꾸기')
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByRole('textbox', { name: '파일 이름' }), { target: { value: '..' } })
    fireEvent.click(within(dialog).getByRole('button', { name: '바꾸기' }))

    expect(await within(dialog).findByText('쓸 수 없는 이름입니다.')).toBeTruthy()
    expect(listChanges(calls)).toEqual([])
})

test('지금 폴더는 고를 수 없고 맨 위로 옮길 수 있다', async () => {
    const calls = renderDetail()
    await openMenuItem('이동')
    const dialog = await screen.findByRole('dialog')

    expect((await within(dialog).findByRole('treeitem', { name: '2026' })).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(within(dialog).getByRole('treeitem', { name: '홈' }))
    fireEvent.click(within(dialog).getByRole('button', { name: '이동' }))
    await waitFor(() => expect(listChanges(calls)).toEqual([['PATCH', DETAIL_PATH, { folderId: null }]]))
})

test('공개는 묻고 바꾸며, 비공개로 바꾸면 주소 복사가 막힌다', async () => {
    const calls = renderDetail()
    fireEvent.click(await screen.findByRole('button', { name: '공개' }))
    expect(await screen.findByText(/주소를 아는 사람은 누구나 볼 수 있습니다/)).toBeTruthy()
    expect(listChanges(calls)).toEqual([])
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '공개' }))

    fireEvent.click(await screen.findByRole('button', { name: '비공개' }))
    await waitFor(() => expect(screen.getByText('공개한 파일만 주소가 있습니다.')).toBeTruthy())
    expect(screen.getByRole('button', { name: '공개 주소 복사' }).getAttribute('aria-disabled')).toBe('true')
    expect(listChanges(calls).map(([, , body]) => body)).toEqual([{ isPublic: true }, { isPublic: false }])
})

test('확인한 뒤에만 지우고 온 목록으로 돌아간다', async () => {
    const calls = renderDetail()
    fireEvent.click(await screen.findByRole('button', { name: '삭제' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(listChanges(calls)).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/manage/drive/assets?kind=document'))
    expect(listChanges(calls)).toEqual([['DELETE', DETAIL_PATH, undefined]])
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('파일을 삭제했습니다.'))
})

test('지우지 못하면 창과 화면이 남는다', async () => {
    renderDetail({ failure: createErrorResponse(500, 'INTERNAL_ERROR', 'Failed') })
    fireEvent.click(await screen.findByRole('button', { name: '삭제' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
})
