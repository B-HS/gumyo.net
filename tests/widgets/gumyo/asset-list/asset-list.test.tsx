import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createDriveAsset, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/drive/assets',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { assetListSchema } = await import('@widgets/gumyo/asset-list/asset-list-query')
const { AssetList } = await import('@widgets/gumyo/asset-list/asset-list.client')

const FOLDERS = [
    createDriveFolderContent({ id: 'folder-1', name: '문서' }),
    createDriveFolderContent({ id: 'folder-2', name: '2026', parentId: 'folder-1' }),
]
const ASSETS = [
    createDriveAsset({ id: 1, originalName: '가.png' }),
    createDriveAsset({ id: 2, originalName: '나.pdf', kind: 'document', folderId: 'folder-2' }),
    createDriveAsset({ id: 3, originalName: '다.zip', kind: 'archive', isPublic: true }),
]
const QUOTA = { used: 50, total: 100, remaining: 50, limits: { maxFileBytes: 1, blockedExtensions: [] } }

const openList = async (search = '', change: (call: HubCall) => Response = () => createDataResponse({ done: [], failed: [] })) => {
    const goneIds = new Set<number>()
    const calls = stubHub((call) => {
        if (call.method === 'POST') return change(call)
        if (call.path.startsWith('/api/drive/quota')) return createDataResponse(QUOTA)
        if (call.path.startsWith('/api/drive/folders')) return createDataResponse(FOLDERS)
        const data = ASSETS.filter(({ id }) => !goneIds.has(id))
        return Response.json({ success: true, data, pagination: { page: 1, limit: 20, total: data.length, totalPages: 1 } })
    })
    render(
        <TooltipProvider>
            <AssetList userId='u1' query={parseListQuery(assetListSchema, search)} storageOrigin='https://storage.example.com' />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByRole('link', { name: '가.png' })
    await screen.findByTitle('문서 / 2026')
    return { calls, goneIds }
}

const choose = (...names: string[]) => names.forEach((name) => fireEvent.click(screen.getByRole('checkbox', { name: `${name} 고르기` })))
const isChosen = (name: string) => screen.getByRole('checkbox', { name: `${name} 고르기` }).getAttribute('aria-checked') === 'true'
const pick = async (trigger: string, item: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: trigger }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: item }))
}
const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))
const listChanges = (calls: readonly HubCall[]) => calls.filter(({ method }) => method === 'POST').map(({ path, body }) => ({ path, body }))

afterEach(() => mock.restore())

test('주소의 조건으로 미리 보기 없이 읽고, 폴더는 경로 이름으로 보인다', async () => {
    const { calls } = await openList('q=보고&kind=document&folderId=folder-2&isPublic=false&sort=updated&order=asc')

    const [, search] = calls.find(({ path }) => path.startsWith('/api/drive/assets?'))?.path.split('?') ?? []
    expect(Object.fromEntries(new URLSearchParams(search))).toMatchObject({
        q: '보고',
        kind: 'document',
        folderId: 'folder-2',
        isPublic: 'false',
        sort: 'updated',
        order: 'asc',
        thumbnail: 'false',
    })
    expect(screen.getByText('폴더: 문서 / 2026')).toBeTruthy()
    expect(screen.getByRole('link', { name: '가.png' }).getAttribute('href')).toStartWith('/manage/drive/assets/1?list=q%3D')
})

test('일부만 지워지면 이름과 이유를 알리고 실패한 것만 고른 채로 둔다', async () => {
    const { calls, goneIds } = await openList('', () => {
        goneIds.add(1)
        return createDataResponse({
            done: [{ kind: 'asset', id: 1 }],
            failed: [
                { kind: 'asset', id: 2, code: 'DRIVE_ASSET_NOT_FOUND' },
                { kind: 'asset', id: 3, code: 'INTERNAL_ERROR' },
            ],
        })
    })

    choose('가.png', '나.pdf', '다.zip')
    await pick('3개 선택', '삭제')
    expect(screen.getByRole('alertdialog').textContent).toContain("'가.png' 외 2개 파일을 삭제할까요?")
    press('취소')
    expect(listChanges(calls)).toEqual([])

    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    await pick('3개 선택', '삭제')
    press('삭제')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledTimes(1))
    expect(toast.showError.mock.calls[0]).toEqual([
        '1개를 삭제했고 2개는 삭제하지 못했습니다.',
        expect.objectContaining({ description: '나.pdf: 이미 없는 파일입니다. 다.zip: 잠시 뒤 다시 시도하세요.' }),
    ])
    expect(listChanges(calls)).toEqual([{ path: '/api/drive/items/delete', body: { assetIds: [1, 2, 3], folderIds: [] } }])
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(screen.queryByRole('link', { name: '가.png' }) === null).toBe(true)
    expect([isChosen('나.pdf'), isChosen('다.zip')]).toEqual([true, true])
})

test('요청이 실패하면 확인 창과 고른 것을 그대로 둔다', async () => {
    await openList('', () => createErrorResponse(500, 'INTERNAL_ERROR', 'down'))

    choose('가.png')
    await pick('1개 선택', '삭제')
    press('삭제')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('파일을 바꾸지 못했습니다.'))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(toast.showSuccess).not.toHaveBeenCalled()
})

test('공개는 묻고 나서, 비공개는 바로 바꾼다', async () => {
    const { calls } = await openList('', () => createDataResponse({ done: [{ kind: 'asset', id: 1 }], failed: [] }))

    choose('가.png')
    await pick('1개 선택', '공개로 바꾸기')
    expect(screen.getByRole('alertdialog').textContent).toContain('주소를 아는 사람은 누구나 볼 수 있습니다.')
    expect(listChanges(calls)).toEqual([])
    press('공개로 바꾸기')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('1개를 공개로 바꿨습니다.'))
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(isChosen('가.png')).toBe(false)

    choose('다.zip')
    await pick('1개 선택', '비공개로 바꾸기')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('1개를 비공개로 바꿨습니다.'))
    expect(listChanges(calls).map(({ body }) => body)).toEqual([
        { assetIds: [1], isPublic: true },
        { assetIds: [3], isPublic: false },
    ])
})

test('홈으로 옮길 때 폴더를 null 로 보낸다', async () => {
    const { calls } = await openList('', () => createDataResponse({ done: [{ kind: 'asset', id: 2 }], failed: [] }))

    choose('나.pdf')
    await pick('1개 선택', '이동')
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByText('홈'))
    fireEvent.click(within(dialog).getByRole('button', { name: '이동' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('1개를 옮겼습니다.'))
    expect(listChanges(calls)).toEqual([{ path: '/api/drive/items/move', body: { assetIds: [2], folderIds: [], targetFolderId: null } }])
})
