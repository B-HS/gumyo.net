import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showSuccess, showError } = setUpFakeToast()

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/drive/folders',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { FolderBrowser } = await import('@widgets/gumyo/folder-browser/folder-browser.client')

const createFolder = (id: string, name: string, parentId: string | null, assetCount: number, sizeBytes: number) =>
    createDriveFolderContent({ id, name, parentId, assetCount, sizeBytes })

const FOLDERS = [
    createFolder('docs', '문서', null, 1, 1000),
    createFolder('year', '2026', 'docs', 2, 2000),
    createFolder('month', '12월', 'year', 3, 3000),
    createFolder('music', '음악', null, 0, 0),
    createFolder('lost', '부모 없는 폴더', 'gone', 0, 0),
    createFolder('loop-a', '순환 A', 'loop-b', 0, 0),
    createFolder('loop-b', '순환 B', 'loop-a', 0, 0),
]

const renderBrowser = (folderId?: string, respondToChange: (call: HubCall) => Response = () => createDataResponse(FOLDERS[0])) => {
    const calls = stubHub((call) => (call.method === 'GET' ? createDataResponse(FOLDERS) : respondToChange(call)))
    render(
        <TooltipProvider>
            <FolderBrowser userId='u1' folderId={folderId} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const openMenu = async (name: string, item: string) => {
    fireEvent.keyDown(await screen.findByRole('button', { name: `${name} 메뉴` }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: item }))
}

const listChanges = (calls: readonly HubCall[]) =>
    calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path, body }))

afterEach(() => mock.restore())

test('맨 위에는 부모가 없는 폴더도 보이고, 하위까지 더한 파일 수와 크기를 적는다', async () => {
    const calls = renderBrowser()

    const row = (await screen.findByRole('link', { name: '문서' })).closest('tr')
    expect(calls[0]?.path).toBe('/api/drive/folders?scope=all')
    expect(row?.textContent).toContain('6')
    expect(screen.getByRole('link', { name: '문서' }).getAttribute('href')).toBe('/manage/drive/folders?folderId=docs')
    expect(screen.getByRole('link', { name: '문서 파일 1개 보기' }).getAttribute('href')).toBe('/manage/drive/assets?folderId=docs')
    expect(screen.getByRole('link', { name: '이 폴더의 파일' }).getAttribute('href')).toBe('/manage/drive/assets?folderId=root')
    expect(screen.getByRole('link', { name: '부모 없는 폴더' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: '2026' })).toBeNull()
})

test('폴더 안에서는 경로를 따라 올라가고, 그 폴더 아래에 만든다', async () => {
    const calls = renderBrowser('year')

    await screen.findByRole('link', { name: '12월' })
    const trail = screen.getByRole('navigation', { name: '폴더 경로' })
    expect(within(trail).getByRole('link', { name: '맨 위' }).getAttribute('href')).toBe('/manage/drive/folders')
    expect(within(trail).getByRole('link', { name: '문서' }).getAttribute('href')).toBe('/manage/drive/folders?folderId=docs')

    fireEvent.click(screen.getByRole('button', { name: '새 폴더' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByRole('textbox', { name: '이름' }), { target: { value: ' 11월 ' } })
    fireEvent.click(within(dialog).getByRole('button', { name: '만들기' }))

    await waitFor(() => expect(showSuccess).toHaveBeenCalled())
    expect(listChanges(calls)).toEqual([{ method: 'POST', path: '/api/drive/folders', body: { name: '11월', parentId: 'year' } }])
})

test('겹치는 이름은 칸 아래에 이유를 보이고, 쓸 수 없는 이름은 보내지 않는다', async () => {
    const calls = renderBrowser(undefined, () => createErrorResponse(409, 'DRIVE_FOLDER_NAME_DUPLICATE', 'duplicate'))

    await openMenu('음악', '이름 바꾸기')
    const dialog = await screen.findByRole('dialog')
    const input = within(dialog).getByRole('textbox', { name: '이름' })
    for (const [name, message] of [
        ['..', '쓸 수 없는 이름입니다.'],
        ['가'.repeat(256), '255자까지 쓸 수 있습니다.'],
    ] as const) {
        fireEvent.change(input, { target: { value: name } })
        fireEvent.click(within(dialog).getByRole('button', { name: '이름 바꾸기' }))
        expect(await within(dialog).findByText(message)).toBeTruthy()
    }
    expect(listChanges(calls)).toEqual([])

    fireEvent.change(input, { target: { value: '문서' } })
    fireEvent.click(within(dialog).getByRole('button', { name: '이름 바꾸기' }))
    expect(await within(dialog).findByText('같은 이름의 폴더가 이미 있습니다.')).toBeTruthy()
})

test('이동할 곳에서 자기 자신과 하위 폴더는 고를 수 없다', async () => {
    const calls = renderBrowser('docs')

    await openMenu('2026', '이동')
    const dialog = await screen.findByRole('dialog')
    const getItem = (name: string) => within(dialog).getByRole('treeitem', { name })
    for (const name of ['문서', '2026', '12월']) expect(getItem(name).getAttribute('aria-disabled')).toBe('true')

    fireEvent.click(getItem('12월'))
    expect(getItem('12월').getAttribute('aria-selected')).toBe('false')
    fireEvent.click(getItem('맨 위'))
    fireEvent.click(within(dialog).getByRole('button', { name: '이동' }))

    await waitFor(() => expect(showSuccess).toHaveBeenCalled())
    expect(listChanges(calls)).toEqual([{ method: 'PATCH', path: '/api/drive/folders/year', body: { parentId: null } }])
})

test('삭제 확인에 함께 지워지는 것을 적고, 취소하면 지우지 않는다', async () => {
    const calls = renderBrowser()

    await openMenu('문서', '삭제')
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('하위 폴더 2개와 파일 6개')
    fireEvent.click(within(dialog).getByRole('button', { name: '취소' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(listChanges(calls)).toEqual([])

    await openMenu('문서', '삭제')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '삭제' }))
    await waitFor(() => expect(showSuccess).toHaveBeenCalled())
    expect(listChanges(calls)).toEqual([{ method: 'DELETE', path: '/api/drive/folders/docs', body: undefined }])
})

test('일부만 지워진 실패는 창을 남기고 폴더를 다시 읽는다', async () => {
    const calls = renderBrowser(undefined, () => createErrorResponse(502, 'DRIVE_ALL_TIERS_FAILED', 'failed'))

    await openMenu('문서', '삭제')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(calls.filter(({ method }) => method === 'GET')).toHaveLength(2))
    expect(showError).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alertdialog')).toBeTruthy()
})

test('없는 폴더는 안내와 맨 위로 가는 링크를 보인다', async () => {
    renderBrowser('missing')

    expect(await screen.findByRole('heading', { name: '없는 폴더입니다' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '맨 위로' }).getAttribute('href')).toBe('/manage/drive/folders')
    expect(screen.queryByRole('button', { name: '새 폴더' })).toBeNull()
})
