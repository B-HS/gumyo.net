import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { moveSortableRow } from '@tests/support/move-sortable-row'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import { AccountList, type AccountListProps } from '@widgets/mail/account-settings/account-list.client'

const ACCOUNTS = [
    createMailboxAccount({ id: 1, email: 'one@example.com', displayName: 'One' }),
    createMailboxAccount({ id: 2, email: 'two@example.com', displayName: 'Two' }),
]

let calls: HubCall[] = []

const renderList = (changes: Partial<AccountListProps> = {}) => {
    const props = {
        accounts: ACCOUNTS,
        isLoading: false,
        onRetryLoad: mock(),
        onOpenEdit: mock(),
        onDelete: mock(),
        onTest: mock(),
        onRetrySync: mock(),
        runningActions: [],
        ...changes,
    }
    render(<AccountList {...props} />, { wrapper: createMailWrapper() })
    return props
}

beforeEach(() => {
    calls = stubHub(() => createDataResponse({}))
})

afterEach(() => {
    mock.restore()
})

describe('줄', () => {
    test('이름이 붙은 목록에 표시 이름, 주소, 제공자를 보인다', () => {
        renderList()

        const list = screen.getByRole('list', { name: 'Connected Accounts' })
        expect(list.tagName).toBe('UL')
        const [first] = within(list).getAllByRole('listitem')
        expect(first?.textContent).toContain('One')
        expect(first?.textContent).toContain('one@example.com')
        expect(first?.textContent).toContain('imap')
    })

    test('표시 이름이 없으면 주소가 제목이고, 받은 적이 없으면 그렇게 적는다', () => {
        renderList({ accounts: [createMailboxAccount({ email: 'solo@example.com', displayName: null, lastSyncAt: null })] })

        expect(screen.getByText('solo@example.com')).toBeDefined()
        expect(screen.getByText('Never synced')).toBeDefined()
    })

    test('버튼마다 자기 계정으로 부른다', () => {
        const account = createMailboxAccount({ id: 5, lastSyncStatus: 'error' })
        const props = renderList({ accounts: [account] })

        expect(screen.getByText('Sync error')).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Test Connection' }))
        fireEvent.click(screen.getByRole('button', { name: 'Edit Account' }))
        fireEvent.click(screen.getByRole('button', { name: 'Retry sync' }))

        expect(props.onTest).toHaveBeenCalledWith(5)
        expect(props.onOpenEdit).toHaveBeenCalledWith(account)
        expect(props.onRetrySync).toHaveBeenCalledWith(5)
    })

    test('동기화 다시 시도는 실패한 계정에만 있다', () => {
        renderList()

        expect(screen.queryByRole('button', { name: 'Retry sync' })).toBeNull()
    })
})

describe('삭제', () => {
    const openConfirm = () => {
        const [, second] = screen.getAllByRole('button', { name: 'Delete' })
        if (second) fireEvent.click(second)
        return within(screen.getByRole('alertdialog', { name: 'Remove this account?' }))
    }

    test('확인해야 그 계정을 지운다', () => {
        const { onDelete } = renderList()

        const dialog = openConfirm()
        expect(onDelete).not.toHaveBeenCalled()
        fireEvent.click(dialog.getByRole('button', { name: 'Delete' }))

        expect(onDelete).toHaveBeenCalledTimes(1)
        expect(onDelete).toHaveBeenCalledWith(2)
    })

    test('취소하면 지우지 않는다', async () => {
        const { onDelete } = renderList()

        fireEvent.click(openConfirm().getByRole('button', { name: 'Cancel' }))

        await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
        expect(onDelete).not.toHaveBeenCalled()
    })
})

test('진행 중인 일의 버튼만 막는다', () => {
    const { onTest } = renderList({
        runningActions: [
            { accountId: 1, type: 'test' },
            { accountId: 2, type: 'delete' },
        ],
    })
    const isBusy = (name: string | RegExp) => screen.getAllByRole('button', { name }).map((button) => button.getAttribute('aria-busy'))

    expect(isBusy(/Test Connection/)).toEqual(['true', null])
    expect(isBusy('Delete')).toEqual([null, 'true'])
    screen.getAllByRole('button', { name: /Test Connection/ }).forEach((button) => fireEvent.click(button))
    expect(onTest).toHaveBeenCalledTimes(1)
    expect(onTest).toHaveBeenCalledWith(2)
})

describe('순서', () => {
    test('손잡이로 옮긴 순서를 저장한다', async () => {
        renderList()

        await moveSortableRow(screen.getByRole('button', { name: 'Reorder Two' }), screen.getAllByRole('listitem'), 'ArrowUp')

        await waitFor(() => expect(calls).toMatchObject([{ method: 'PUT', path: '/api/mail/accounts/order', body: { accountIds: [2, 1] } }]))
    })

    test('처음 계정은 위로 옮기지 않는다', async () => {
        renderList()

        await moveSortableRow(screen.getByRole('button', { name: 'Reorder One' }), screen.getAllByRole('listitem'), 'ArrowUp')

        expect(calls).toEqual([])
    })
})

describe('목록이 없을 때', () => {
    test('불러오는 동안에는 뼈대를 보인다', () => {
        renderList({ accounts: [], isLoading: true })

        expect(screen.getByRole('status', { name: 'Loading...' })).toBeDefined()
        expect(screen.queryByText('No accounts connected')).toBeNull()
    })

    test('불러오지 못하면 알리고 다시 시도할 수 있다', () => {
        const { onRetryLoad } = renderList({ accounts: [], isError: true })

        expect(screen.getByRole('alert').textContent).toContain("Couldn't load accounts")
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

        expect(onRetryLoad).toHaveBeenCalledTimes(1)
    })

    test('계정이 없으면 빈 화면을 보인다', () => {
        renderList({ accounts: [] })

        expect(screen.getByText('No accounts connected')).toBeDefined()
        expect(screen.queryByRole('list')).toBeNull()
    })
})
