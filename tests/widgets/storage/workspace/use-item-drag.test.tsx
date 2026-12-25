import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { Active, DroppableContainer, Over } from '@dnd-kit/core'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { DriveItem } from '@entities/drive/drive.type'
import { QUERY_KEY } from '@shared/query/query-key'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolderContent } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace: mock() }) }))
mockNextIntl(koMessages)

const { useItemDrag } = await import('@widgets/storage/workspace/use-item-drag')

notifyManager.setScheduler(queueMicrotask)

const USER_ID = 'u1'
const FOLDERS = [
    createDriveFolderContent({ id: 'work', name: 'Work' }),
    createDriveFolderContent({ id: 'reports', name: 'Reports', parentId: 'work' }),
]
const FILE: DriveItem = { kind: 'asset', data: createDriveAsset({ id: 1, originalName: 'plan.txt', folderId: 'work' }) }
const REPORTS: DriveItem = { kind: 'folder', data: FOLDERS[1] }
const RECT = { left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }
const POINTER = { x: 90, y: 90 }

const originalElementsFromPoint = document.elementsFromPoint

let calls: ReturnType<typeof stubHub>

const listWrites = () => calls.filter(({ method }) => method !== 'GET')

const createActive = (items: readonly DriveItem[]): Active => ({
    id: 'dragged',
    data: { current: { items } },
    rect: { current: { initial: null, translated: null } },
})

const createOver = (folderId: string | null): Over => ({ id: 'place', rect: RECT, disabled: false, data: { current: { folderId } } })

const createContainer = (id: string): DroppableContainer => ({
    id,
    key: id,
    data: { current: {} },
    disabled: false,
    node: { current: document.createElement('div') },
    rect: { current: RECT },
})

const renderDrag = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(QUERY_KEY.DRIVE.FOLDER_TREE(USER_ID), FOLDERS)
    return renderHook(() => useItemDrag(USER_ID), { wrapper: createQueryWrapper(queryClient) }).result
}

const dropOn = async (items: readonly DriveItem[], over: Over | null) => {
    const result = renderDrag()
    const active = createActive(items)
    const event = { activatorEvent: new Event('mousedown'), active, collisions: null, delta: { x: 0, y: 0 }, over }
    act(() => result.current.contextProps.onDragStart({ active, activatorEvent: event.activatorEvent }))
    await act(async () => result.current.contextProps.onDragEnd(event))
    return result
}

beforeEach(() => {
    calls = stubHub(({ method }) => createDataResponse(method === 'GET' ? FOLDERS : { done: [{ kind: 'asset', id: 1 }], failed: [] }))
})

afterEach(() => {
    document.elementsFromPoint = originalElementsFromPoint
    mock.restore()
})

describe('놓기', () => {
    test('함께 끌던 것을 모두 한 번에 옮기고 홈은 null 로 보낸다', async () => {
        await dropOn([REPORTS, FILE], createOver(null))

        expect(listWrites()).toMatchObject([{ method: 'POST', body: { assetIds: [1], folderIds: ['reports'], targetFolderId: null } }])
    })

    test.each<[string, DriveItem, Over | null]>([
        ['놓을 곳이 아닌 곳', FILE, null],
        ['이미 들어 있는 폴더', FILE, createOver('work')],
        ['자기 자신', REPORTS, createOver('reports')],
        ['자기 안의 폴더', { kind: 'folder', data: FOLDERS[0] }, createOver('reports')],
    ])('%s 에 놓으면 요청하지 않는다', async (_name, item, over) => {
        const result = await dropOn([item], over)

        expect(listWrites()).toHaveLength(0)
        expect(result.current.dragLabel).toBeNull()
    })
})

test('끄는 동안 이름을, 여러 개면 개수를 보인다', () => {
    const result = renderDrag()
    const start = (items: readonly DriveItem[]) =>
        act(() => result.current.contextProps.onDragStart({ active: createActive(items), activatorEvent: new Event('mousedown') }))

    start([FILE])
    expect(result.current.dragLabel).toBe('plan.txt')
    start([FILE, REPORTS])
    expect(result.current.dragLabel).toBe('2개')
})

test('취소한 키 입력이 끝날 때까지는 끄는 중으로 본다', async () => {
    const result = renderDrag()
    act(() => result.current.contextProps.onDragStart({ active: createActive([FILE]), activatorEvent: new Event('mousedown') }))
    act(() => result.current.contextProps.onDragCancel())

    expect(result.current.readIsDragging()).toBe(true)
    await waitFor(() => expect(result.current.readIsDragging()).toBe(false))
})

test('포인터 아래에 실제로 보이는 곳만 고른다', () => {
    const result = renderDrag()
    const [visible, scrolledOut] = [createContainer('visible'), createContainer('scrolled-out')]
    document.elementsFromPoint = () => (visible.node.current ? [visible.node.current] : [])

    const collisions = result.current.contextProps.collisionDetection({
        active: createActive([FILE]),
        collisionRect: { ...RECT, left: 500, right: 600 },
        droppableRects: new Map([
            ['visible', RECT],
            ['scrolled-out', RECT],
        ]),
        droppableContainers: [scrolledOut, visible],
        pointerCoordinates: POINTER,
    })

    expect(collisions.map(({ id }) => id)).toEqual(['visible'])
})
