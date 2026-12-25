import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/drive/assets',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { driveAssetListSchema } = await import('@widgets/gumyo/drive-admin/drive-admin-query')
const { DriveAssetList } = await import('@widgets/gumyo/drive-admin/drive-asset-list.client')

const ASSET = {
    id: 7,
    userId: 'user-1',
    userEmail: 'member@example.com',
    originalName: '보고서.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    folderId: 'folder-1',
    folderName: '문서',
    storageTiers: 'L1,L3',
    uploadStatus: 'ready',
    isPublic: true,
    accessCount: 1234,
    lastViewedAt: null,
    createdAt: '2026-12-25T01:00:00.000Z',
}

const readAsset = () => Response.json({ success: true, data: [ASSET], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })

const openList = async (search = '', { canDelete = true, remove = () => createDataResponse({ id: ASSET.id }) } = {}) => {
    const calls = stubHub((call: HubCall) => (call.method === 'DELETE' ? remove() : readAsset()))
    render(
        <TooltipProvider>
            <DriveAssetList query={parseListQuery(driveAssetListSchema, search)} canDelete={canDelete} canListUsers={false} canOpenUsers={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText(ASSET.originalName)
    return calls
}

const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

afterEach(() => mock.restore())

test('주소의 조건으로 읽고, 폴더와 사용자의 이름을 조건 줄에 보인다', async () => {
    const calls = await openList('q=보고&tier=L3&status=ready&folderId=folder-1&userId=user-1&sort=accessCount&order=asc')

    const [path, search] = calls[0]?.path.split('?') ?? []
    expect(path).toBe('/api/drive/admin/assets')
    expect(Object.fromEntries(new URLSearchParams(search))).toMatchObject({
        q: '보고',
        tier: 'L3',
        status: 'ready',
        folderId: 'folder-1',
        userId: 'user-1',
        sort: 'accessCount',
        order: 'asc',
    })
    expect(['검색어', '저장 위치', '상태', '폴더', '사용자'].every((name) => screen.getByRole('link', { name: `${name} 조건 빼기` }))).toBe(true)
    expect(screen.getByText('폴더: 문서')).toBeTruthy()
    expect(screen.getByText('빠른 저장소, Google Drive')).toBeTruthy()
})

test('hub 가 거절하는 값은 보내지 않는다', () => {
    expect(parseListQuery(driveAssetListSchema, `tier=L2&status=deleted&sort=id&q=${'가'.repeat(101)}`)).toEqual({ page: 1 })
})

test('빠른 보기에서 그 파일의 이동 기록으로 간다', async () => {
    await openList()

    fireEvent.click(screen.getByRole('button', { name: '보고서.pdf 빠른 보기' }))
    const link = within(screen.getByRole('dialog')).getByRole('link', { name: '이동 기록 보기' })
    expect(link.getAttribute('href')).toBe('/admin/drive/lifecycle-logs?assetId=7')
})

test('삭제는 이름, 소유자, 크기, 공개 여부를 보이고 확인한 뒤에만 보낸다', async () => {
    const calls = await openList()
    const listDeletes = () => calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)

    fireEvent.click(screen.getByRole('button', { name: '보고서.pdf 삭제' }))
    const text = screen.getByRole('alertdialog').textContent
    expect(['보고서.pdf', 'member@example.com', '2.0 KB', '공개', '되돌릴 수 없습니다.'].every((word) => text.includes(word))).toBe(true)
    press('취소')
    expect(listDeletes()).toEqual([])

    fireEvent.click(screen.getByRole('button', { name: '보고서.pdf 삭제' }))
    press('삭제')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('파일을 삭제했습니다.'))
    expect(listDeletes()).toEqual(['/api/drive/admin/assets/7'])
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
})

test('삭제가 실패하면 창을 그대로 두고, 이미 없는 파일이면 닫는다', async () => {
    const replies = [createErrorResponse(500, 'INTERNAL_SERVER_ERROR', 'down'), createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', 'missing')]
    await openList('', { remove: () => replies.shift() ?? createDataResponse({ id: ASSET.id }) })

    fireEvent.click(screen.getByRole('button', { name: '보고서.pdf 삭제' }))
    press('삭제')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('파일을 삭제하지 못했습니다.'))
    await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' }).hasAttribute('aria-busy')).toBe(false))

    press('삭제')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('이미 없는 항목입니다.'))
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(toast.showSuccess).not.toHaveBeenCalled()
})

test('지울 권한이 없으면 삭제가 없다', async () => {
    await openList('', { canDelete: false })
    expect(screen.queryByRole('button', { name: '보고서.pdf 삭제' })).toBeNull()
})
