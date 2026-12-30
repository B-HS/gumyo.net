import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, renderHook, waitFor } from '@testing-library/react'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'
import { useAccountReorder } from '@widgets/mail/account-reorder/use-account-reorder'

let calls: ReturnType<typeof stubHub>

beforeEach(() => {
    calls = stubHub(() => createDataResponse({ updated: true }))
})

afterEach(() => {
    mock.restore()
})

const ACCOUNTS = [
    createMailboxAccount({ id: 1, displayName: 'Work' }),
    createMailboxAccount({ id: 2, displayName: null, email: 'home@example.com' }),
    createMailboxAccount({ id: 3, displayName: 'Side' }),
]

describe('useAccountReorder', () => {
    test('아래로 이동은 바뀐 전체 순서를 순서 저장 엔드포인트로 보낸다', async () => {
        const { result } = renderHook(() => useAccountReorder(ACCOUNTS), { wrapper: createMailWrapper() })

        act(() => result.current.moveDown(1))

        await waitFor(() => expect(calls).toHaveLength(1))
        expect(calls[0]).toMatchObject({ method: 'PUT', path: '/api/mail/accounts/order', body: { accountIds: [2, 1, 3] } })
    })

    test('위로 이동과 정렬 목록의 순서를 같은 저장 경로로 보낸다', async () => {
        const { result } = renderHook(() => useAccountReorder(ACCOUNTS), { wrapper: createMailWrapper() })

        act(() => result.current.moveUp(3))
        await waitFor(() => expect(result.current.orderedAccounts).toBe(ACCOUNTS))
        expect(calls[0]?.body).toEqual({ accountIds: [1, 3, 2] })

        act(() => result.current.sortableProps.onReorder(0, 2))
        await waitFor(() => expect(calls).toHaveLength(2))
        expect(calls[1]?.body).toEqual({ accountIds: [2, 3, 1] })
    })

    test('저장하기 전부터 새 순서를 보이고, 저장이 끝나면 받은 순서를 따른다', async () => {
        const { result } = renderHook(() => useAccountReorder(ACCOUNTS), { wrapper: createMailWrapper() })

        act(() => result.current.sortableProps.onReorder(0, 1))
        expect(result.current.orderedAccounts.map(({ id }) => id)).toEqual([2, 1, 3])
        expect(result.current.sortableProps.ids).toEqual(['2', '1', '3'])

        await waitFor(() => expect(result.current.orderedAccounts).toBe(ACCOUNTS))
    })

    test('목록 끝에서는 이동할 수 없다고 알리고 요청을 보내지 않는다', async () => {
        const { result } = renderHook(() => useAccountReorder(ACCOUNTS), { wrapper: createMailWrapper() })

        expect(result.current.canMoveUp(1)).toBe(false)
        expect(result.current.canMoveDown(1)).toBe(true)
        expect(result.current.canMoveUp(3)).toBe(true)
        expect(result.current.canMoveDown(3)).toBe(false)
        expect(result.current.canMoveDown(99)).toBe(false)

        act(() => result.current.moveUp(1))
        act(() => result.current.moveDown(3))
        await new Promise((resolve) => setTimeout(resolve, 10))
        expect(calls).toHaveLength(0)
    })

    test('스크린리더 안내 문구를 계정 이름과 위치로 만든다', () => {
        const { result } = renderHook(() => useAccountReorder(ACCOUNTS), { wrapper: createMailWrapper() })
        const { labels } = result.current.sortableProps

        expect(labels.instructions).toContain('arrow keys')
        expect(labels.pickedUp({ id: '1', position: 1, total: 3 })).toBe('Picked up Work. Position 1 of 3.')
        expect(labels.moved({ id: '2', position: 1, total: 3 })).toBe('home@example.com moved to position 1 of 3.')
        expect(labels.dropped({ id: '3', position: 2, total: 3 })).toBe('Side dropped at position 2 of 3.')
        expect(labels.cancelled({ id: '1', position: 1, total: 3 })).toBe('Reordering cancelled. Work stays at position 1.')
    })
})
