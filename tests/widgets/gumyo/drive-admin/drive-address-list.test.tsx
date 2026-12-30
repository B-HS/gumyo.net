import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/drive/addresses',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { DriveAddressList } = await import('@widgets/gumyo/drive-admin/drive-address-list.client')

const OLD = 'https://blogimg.gumyo.net/a.webp'
const NEW = 'https://files.gumyo.net/files/a.webp'
const ADDRESSES = [
    { place: 'post', id: '54', title: '첫 글', table: 'posts', column: 'description', old: OLD, new: NEW, state: 'moved' },
    { place: 'comment', id: '3', title: '첫 글', table: 'comments', column: 'comment', old: `${OLD}2`, new: null, state: 'unknown' },
]

const openList = async (answers: (() => Response)[] = [], canMove = true) => {
    const calls = stubHub(({ method }: HubCall) =>
        method === 'POST'
            ? (answers.shift() ?? (() => createErrorResponse(500, 'INTERNAL_ERROR', 'failed')))()
            : createDataResponse({ addresses: ADDRESSES }),
    )
    render(
        <TooltipProvider>
            <DriveAddressList canMove={canMove} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText(OLD)
    return calls
}

const progress = (moved: number, left: number) => () => createDataResponse({ listed: moved, moved, missing: ['b'], left })

afterEach(() => mock.restore())

test('적힌 주소와 새 주소와 쓰인 곳을 보인다', async () => {
    await openList()

    expect(screen.getByText(NEW)).toBeTruthy()
    expect(screen.getByText('글 54')).toBeTruthy()
    expect(screen.getByText('모르는 파일')).toBeTruthy()
    expect(screen.getByRole('button', { name: '목록 받기' })).toBeTruthy()
})

test('옮길 것이 없을 때까지 이어서 복사하고 목록을 다시 읽는다', async () => {
    const calls = await openList([progress(200, 31), progress(30, 1), progress(0, 1)])
    fireEvent.click(screen.getByRole('button', { name: '예전 그림을 새 주소로 복사' }))

    await screen.findByText('그림 230개를 복사했습니다. 남은 그림 1개, 저장소에 없는 그림 1개')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('새 주소로 복사했습니다.'))
    expect(calls.filter(({ method }) => method === 'POST').map(({ path }) => path)).toEqual(Array(3).fill('/api/drive/admin/files/move'))
    expect(calls.filter(({ method }) => method !== 'POST')).toHaveLength(2)
})

test('권한이 없으면 복사하는 단추가 없다', async () => {
    await openList([], false)

    expect(screen.queryByRole('button', { name: '예전 그림을 새 주소로 복사' })).toBeNull()
})
