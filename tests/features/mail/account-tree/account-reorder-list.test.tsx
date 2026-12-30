import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { AccountReorderList } from '@features/mail/account-tree/account-reorder-list'
import type { SortableRowsLabels } from '@features/sortable-rows/sortable-rows'
import { createMailboxAccount, createMailboxFolder } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'
import { moveSortableRow } from '@tests/support/move-sortable-row'

const LABELS: SortableRowsLabels = {
    instructions: 'hint',
    pickedUp: () => 'picked',
    moved: ({ id, position }) => `${id} moved to ${position}`,
    dropped: ({ id, position }) => `${id} dropped at ${position}`,
    cancelled: () => 'cancelled',
}

afterEach(() => {
    mock.restore()
})

const WORK = createMailboxAccount({ id: 1, displayName: 'Work', email: 'work@example.com', lastSyncStatus: 'error' })
const HOME = createMailboxAccount({ id: 2, displayName: 'Home', email: 'home@example.com' })

type ListProps = ComponentProps<typeof AccountReorderList>

const renderList = (overrides: Partial<ListProps> = {}) => {
    const props: ListProps = {
        accounts: [WORK, HOME],
        foldersByAccount: { 1: [createMailboxFolder({ id: 11, accountId: 1, unreadCount: 4 })], 2: [] },
        syncingAccountIds: new Set<number>(),
        ids: ['1', '2'],
        labels: LABELS,
        onReorder: mock(),
        onSync: mock(),
        onHistoricalSync: mock(),
        onMarkAllRead: mock(),
        onMoveUp: mock(),
        onMoveDown: mock(),
        canMoveUp: (accountId) => accountId !== 1,
        canMoveDown: (accountId) => accountId !== 2,
        ...overrides,
    }
    const view = render(
        <MailIntlWrapper>
            <TooltipProvider>
                <AccountReorderList {...props} />
            </TooltipProvider>
        </MailIntlWrapper>,
    )
    return { ...view, props }
}

const openContextMenu = (target: Element) => {
    fireEvent.pointerDown(target, { button: 2, ctrlKey: false })
    fireEvent.contextMenu(target)
}

describe('AccountReorderList', () => {
    test('계정 행만 남기고 시작 쪽에 손잡이를 두며 동기화 · 오류 버튼과 폴더를 숨긴다', () => {
        const { getByRole, queryByRole } = renderList()
        const work = getByRole('region', { name: 'work@example.com' })

        expect(within(work).getByRole('button', { name: 'Reorder Work' })).toBeDefined()
        expect(work.textContent).toContain('Work')
        expect(work.textContent).toContain('4 unread')
        expect(queryByRole('button', { name: 'Sync now' })).toBeNull()
        expect(queryByRole('button', { name: 'Last sync failed. Click to retry.' })).toBeNull()
        expect(queryByRole('list')).toBeNull()
    })

    test('마지막 계정 묶음은 아래 선을 지워 사이드바 푸터 윗선과 겹치지 않게 한다', () => {
        const { getByRole } = renderList()

        expect(getByRole('region', { name: 'home@example.com' }).className).toContain('last:border-b-0')
    })

    test('손잡이를 스페이스로 집어 화살표로 옮기고 놓으면 옮긴 자리를 알리고 읽어 준다', async () => {
        const { getByRole, getAllByRole, props } = renderList()

        await moveSortableRow(getByRole('button', { name: 'Reorder Work' }), getAllByRole('region'), 'ArrowDown')

        await waitFor(() => expect(props.onReorder).toHaveBeenCalledWith(0, 1))
        expect(getByRole('status').textContent).toBe('1 dropped at 2')
    })

    test('편집 중에도 계정 메뉴의 아래로 이동을 쓸 수 있다', async () => {
        const { getByRole, findByRole, props } = renderList()

        openContextMenu(within(getByRole('region', { name: 'work@example.com' })).getByText('Work'))
        expect((await findByRole('menuitem', { name: 'Move up' })).getAttribute('aria-disabled')).toBe('true')
        fireEvent.click(await findByRole('menuitem', { name: 'Move down' }))

        expect(props.onMoveDown).toHaveBeenCalledWith(1)
    })
})
