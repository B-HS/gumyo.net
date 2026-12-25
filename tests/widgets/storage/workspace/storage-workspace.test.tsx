import { afterAll, afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveItem } from '@entities/drive/drive.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { QUERY_KEY } from '@shared/query/query-key'
import { BARS_HEIGHT_VARIABLE } from '@shared/storage/constants/site'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json(null)) }))
mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ replace }),
    useSearchParams: () => new URLSearchParams(window.location.search),
}))
mockNextIntl(koMessages)

const { StorageWorkspace } = await import('@widgets/storage/workspace/storage-workspace.client')

notifyManager.setScheduler(queueMicrotask)

const USER_ID = 'u1'
const WIDE_PX = 1440
const INITIAL_WIDTH_PX = window.innerWidth
const USER = { id: USER_ID, name: '사용자', email: 'user@example.com' }
const FOLDER = createDriveFolderContent({ id: 'work', name: 'Work' })
const FILE = createDriveAsset({ id: 1, originalName: 'plan.txt', mimeType: 'text/plain', kind: 'document' })
const FILE_ITEM: DriveItem = { kind: 'asset', data: FILE }
const QUOTA = { used: 10, total: 100, remaining: 90, limits: { maxFileBytes: 100, blockedExtensions: [] } }

const readView = () => selectFolderView(null)(useStorageStore.getState())
const readDialog = () => useStorageStore.getState().dialog
const select = (patch: Parameters<ReturnType<typeof useStorageStore.getState>['updateFolderView']>[1]) =>
    act(() => useStorageStore.getState().updateFolderView(null, patch))
const press = (key: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init })

const renderWorkspace = async () => {
    stubHub(({ path }) => {
        if (path.includes('/folders')) return createDataResponse([FOLDER])
        if (path.includes('/assets'))
            return Response.json({ success: true, data: [FILE], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })
        return createDataResponse(QUOTA)
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, { user: USER, permissions: {} })
    const createScreen = () => (
        <TooltipProvider>
            <StorageWorkspace userId={USER_ID} />
        </TooltipProvider>
    )
    const view = render(createScreen(), { wrapper: createQueryWrapper(queryClient) })
    await waitFor(() => expect(findCard('1')).not.toBeNull())
    return { queryClient, rerenderWorkspace: () => view.rerender(createScreen()), ...view }
}

const findCard = (id: string) => document.querySelector<HTMLElement>(`button[data-drive-place=content][data-drive-item-id="${id}"]`)

beforeEach(() => {
    Object.assign(window, { innerWidth: WIDE_PX })
    window.history.replaceState(null, '', '/storage')
    useStorageStore.getState().reset()
    replace.mockClear()
})

afterEach(() => {
    mock.restore()
})

afterAll(() => {
    Object.assign(window, { innerWidth: INITIAL_WIDTH_PX })
})

test('끌기 안내가 화면의 언어로 나온다', async () => {
    await renderWorkspace()
    const instructions = document.getElementById(findCard('1')?.getAttribute('aria-describedby') ?? '')

    expect(instructions?.textContent).toBe(koMessages.dragInstructions)
    expect(document.body.textContent).not.toContain('To pick up a draggable item')
})

describe('단축키', () => {
    test('모두 고르고 Delete 로 삭제를 확인한다. 창이 열려 있으면 듣지 않는다', async () => {
        await renderWorkspace()
        press('a', { ctrlKey: true })
        const { selectedItems } = readView()
        expect(selectedItems.map(({ data }) => data.id)).toEqual(['work', 1])

        press('F2')
        expect(readDialog()).toBeNull()

        press('Delete')
        const dialog = readDialog()
        expect(dialog).toEqual({ kind: 'delete', items: selectedItems })

        await screen.findByRole('alertdialog')
        press('F2')
        press('a', { ctrlKey: true })
        expect(readDialog()).toBe(dialog)
    })

    test('F2 는 하나를 골랐을 때 이름 변경을 연다', async () => {
        await renderWorkspace()
        select({ selectedItems: [FILE_ITEM] })
        press('F2')

        expect(readDialog()).toEqual({ kind: 'rename', item: FILE_ITEM })
    })

    test('Esc 는 고른 것과 상세를 풀고 상세 안의 초점을 카드로 돌려준다', async () => {
        await renderWorkspace()
        select({ selectedItems: [FILE_ITEM], detailItem: FILE_ITEM })
        screen.getByRole('button', { name: '닫기' }).focus()
        press('Escape')

        expect(readView()).toMatchObject({ selectedItems: [], detailItem: null })
        expect(document.activeElement).toBe(findCard('1'))
    })
})

test('폴더를 열어 카드가 사라지면 초점이 새 목록으로 간다', async () => {
    const { rerenderWorkspace } = await renderWorkspace()
    findCard('work')?.focus()
    window.history.replaceState(null, '', '/storage?folder=work')
    await act(async () => rerenderWorkspace())

    expect(document.activeElement === document.body).toBe(false)
    expect(document.activeElement?.contains(findCard('1'))).toBe(true)
})

test('알림이 도구 막대와 올리기 목록 아래에 뜨도록 두 막대의 높이를 알리고, 떠나면 지운다', async () => {
    const readHeight = () => document.documentElement.style.getPropertyValue(BARS_HEIGHT_VARIABLE)
    const observed: Element[] = []
    const OriginalResizeObserver = globalThis.ResizeObserver
    let notify = () => {}
    globalThis.ResizeObserver = class extends OriginalResizeObserver {
        constructor(callback: ResizeObserverCallback) {
            super(callback)
            this.observe = (element) => {
                if (!element.contains(screen.queryByRole('button', { name: koMessages.upload }))) return
                observed.push(element)
                notify = () => callback([], this)
            }
        }
    }
    try {
        const { unmount } = await renderWorkspace()
        act(() => useStorageStore.getState().addUploads([{ id: '1', fileName: 'a.txt', progress: 0, status: 'pending' }]))
        expect(observed.at(-1)?.contains(screen.getByRole('region', { name: koMessages.transferList }))).toBe(true)

        Object.defineProperty(observed.at(-1), 'offsetHeight', { value: 112 })
        notify()
        expect(readHeight()).toBe('112px')

        unmount()
        expect(readHeight()).toBe('')
    } finally {
        globalThis.ResizeObserver = OriginalResizeObserver
    }
})

test('화면을 떠나면 열어 둔 창을 닫는다', async () => {
    const { unmount } = await renderWorkspace()
    act(() => useStorageStore.getState().openDialog({ kind: 'delete', items: [FILE_ITEM] }))
    unmount()

    expect(readDialog()).toBeNull()
})

test('로그인이 끝나면 보던 폴더를 담아 로그인 화면으로 간다', async () => {
    window.history.replaceState(null, '', '/storage?folder=work')
    const { queryClient } = await renderWorkspace()
    expect(replace).not.toHaveBeenCalled()
    act(() => queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, null))

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login?next=%2Fstorage%3Ffolder%3Dwork'))
})

test('다른 사용자가 되면 문서를 새로 읽는다', async () => {
    const { queryClient } = await renderWorkspace()
    const reload = mock()
    const originalReload = window.location.reload
    window.location.reload = reload
    act(() => queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, { user: { ...USER, id: 'u2' }, permissions: {} }))

    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
    window.location.reload = originalReload
})
