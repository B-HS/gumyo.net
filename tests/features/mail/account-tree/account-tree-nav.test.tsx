import { describe, expect, mock, test } from 'bun:test'
import { render, fireEvent, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { AccountTreeNav } from '@features/mail/account-tree/account-tree-nav'
import { createMailboxAccount, createMailboxFolder } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const WORK = createMailboxAccount({ id: 1, displayName: 'Work', email: 'work@example.com' })
const HOME = createMailboxAccount({ id: 2, displayName: null, email: 'home@example.com' })

const FOLDERS = {
    1: [
        createMailboxFolder({ id: 12, accountId: 1, name: 'Sent', type: 'sent', unreadCount: 0 }),
        createMailboxFolder({ id: 11, accountId: 1, name: 'INBOX', type: 'inbox', unreadCount: 3 }),
        createMailboxFolder({ id: 13, accountId: 1, name: 'YELLOW_STAR', type: 'custom', unreadCount: 2 }),
        createMailboxFolder({ id: 14, accountId: 1, name: 'Receipts', type: 'custom', unreadCount: 0 }),
    ],
    2: [],
}

type TreeProps = ComponentProps<typeof AccountTreeNav>

const renderTree = (overrides: Partial<TreeProps> = {}) => {
    const props: TreeProps = {
        accounts: [WORK, HOME],
        foldersByAccount: FOLDERS,
        selectedFolderId: 11,
        starredAccountId: undefined,
        onFolderSelect: mock(),
        onStarredSelect: mock(),
        onSync: mock(),
        onHistoricalSync: mock(),
        onMarkAllRead: mock(),
        syncingAccountIds: new Set<number>(),
        ...overrides,
    }
    const view = render(
        <MailIntlWrapper>
            <TooltipProvider>
                <AccountTreeNav {...props} />
            </TooltipProvider>
        </MailIntlWrapper>,
    )
    return { ...view, props }
}

const openContextMenu = (target: Element) => {
    fireEvent.pointerDown(target, { button: 2, ctrlKey: false })
    fireEvent.contextMenu(target)
}

const readAccountSection = (getByRole: ReturnType<typeof render>['getByRole'], email: string) => getByRole('region', { name: email })

describe('AccountTreeNav', () => {
    test('계정마다 묶음을 그리고 첫 폴더 바로 다음에 별표 폴더를 넣는다', () => {
        const { getByRole } = renderTree()
        const work = readAccountSection(getByRole, 'work@example.com')
        const labels = within(work)
            .getAllByRole('listitem')
            .map((item) => item.querySelector('button span')?.textContent)

        expect(labels).toEqual(['Inbox', 'Starred', 'Sent', 'Receipts'])
        expect(within(work).getByRole('button', { name: 'Inbox 3 unread' })).toBeDefined()
        expect(within(work).queryByText('YELLOW_STAR')).toBeNull()
    })

    test('폴더가 없는 계정은 별표 폴더만 그리고 표시 이름이 없으면 이메일을 이름으로 쓴다', () => {
        const { getByRole } = renderTree()
        const home = readAccountSection(getByRole, 'home@example.com')

        expect(within(home).getByRole('button', { name: 'home@example.com' })).toBeDefined()
        expect(
            within(home)
                .getAllByRole('listitem')
                .map((item) => item.querySelector('button span')?.textContent),
        ).toEqual(['Starred'])
    })

    test('폴더와 별표 항목은 키보드로 고를 수 있는 버튼이고 현재 폴더에 aria-current 를 준다', () => {
        const { getByRole, props } = renderTree({ starredAccountId: undefined })
        const work = readAccountSection(getByRole, 'work@example.com')
        const inbox = within(work).getByRole('button', { name: /^Inbox/ })
        const sent = within(work).getByRole('button', { name: 'Sent' })

        expect(inbox.tagName).toBe('BUTTON')
        expect(inbox.getAttribute('type')).toBe('button')
        expect(inbox.getAttribute('aria-current')).toBe('page')
        expect(sent.getAttribute('aria-current')).toBeNull()

        fireEvent.click(sent)
        expect(props.onFolderSelect).toHaveBeenCalledWith(FOLDERS[1][0])

        fireEvent.click(within(work).getByRole('button', { name: 'Starred' }))
        expect(props.onStarredSelect).toHaveBeenCalledWith(1)
    })

    test('별표 보기에서는 그 계정의 별표 항목만 현재 위치로 표시한다', () => {
        const { getByRole } = renderTree({ selectedFolderId: undefined, starredAccountId: 2 })

        expect(within(readAccountSection(getByRole, 'home@example.com')).getByRole('button', { name: 'Starred' }).getAttribute('aria-current')).toBe(
            'page',
        )
        expect(
            within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Starred' }).getAttribute('aria-current'),
        ).toBeNull()
    })

    test('계정 행을 누르면 폴더 목록을 접고 접힌 계정에 안읽음 합계를 보인다', () => {
        const { getByRole } = renderTree()
        const work = readAccountSection(getByRole, 'work@example.com')
        const toggle = within(work).getByRole('button', { name: 'Work' })
        const folderList = within(work).getByRole('list')

        expect(toggle.getAttribute('aria-expanded')).toBe('true')
        expect(toggle.getAttribute('aria-controls')).toBe(folderList.id)
        expect(folderList.hidden).toBe(false)

        fireEvent.click(toggle)

        expect(toggle.getAttribute('aria-expanded')).toBe('false')
        expect(folderList.hidden).toBe(true)
        expect(within(work).getByRole('button', { name: 'Work 5 unread' })).toBe(toggle)

        fireEvent.click(toggle)
        expect(toggle.getAttribute('aria-expanded')).toBe('true')
    })

    test('펼침 상태를 넘기면 그 값을 따르고 누를 때 onToggleAccount 만 부른다', () => {
        const onToggleAccount = mock()
        const { getByRole } = renderTree({ openState: { 1: false }, onToggleAccount })
        const toggle = within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Work 5 unread' })

        expect(toggle.getAttribute('aria-expanded')).toBe('false')
        fireEvent.click(toggle)

        expect(onToggleAccount).toHaveBeenCalledWith(1)
        expect(toggle.getAttribute('aria-expanded')).toBe('false')
    })

    test('동기화 버튼은 그 계정을 동기화하고 진행 중에는 비활성과 진행 표시를 보인다', () => {
        const { getByRole, props, rerender } = renderTree()
        const work = readAccountSection(getByRole, 'work@example.com')

        fireEvent.click(within(work).getByRole('button', { name: 'Sync now' }))
        expect(props.onSync).toHaveBeenCalledWith(1)

        rerender(
            <MailIntlWrapper>
                <TooltipProvider>
                    <AccountTreeNav {...props} syncingAccountIds={new Set([1])} />
                </TooltipProvider>
            </MailIntlWrapper>,
        )
        const syncButton = within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Sync now' })
        expect(syncButton.hasAttribute('disabled')).toBe(true)
        expect(within(syncButton).getByRole('status', { name: 'Loading...' })).toBeDefined()
    })

    test('동기화 오류 계정에만 오류 버튼을 두고 누르면 다시 동기화한다', () => {
        const failed = createMailboxAccount({ id: 1, displayName: 'Work', email: 'work@example.com', lastSyncStatus: 'error' })
        const { getByRole, props } = renderTree({ accounts: [failed, HOME] })

        const retry = within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Last sync failed. Click to retry.' })
        fireEvent.click(retry)

        expect(props.onSync).toHaveBeenCalledWith(1)
        expect(
            within(readAccountSection(getByRole, 'home@example.com')).queryByRole('button', { name: 'Last sync failed. Click to retry.' }),
        ).toBeNull()
    })

    test('계정 우클릭 메뉴의 동기화 · 과거 메일 동기화 · 모두 읽음이 각 동작을 부른다', async () => {
        const { getByRole, findByRole, props } = renderTree()
        const toggle = within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Work' })

        openContextMenu(toggle)
        fireEvent.click(await findByRole('menuitem', { name: 'Sync' }))
        expect(props.onSync).toHaveBeenCalledWith(1)

        openContextMenu(toggle)
        fireEvent.click(await findByRole('menuitem', { name: 'Full Sync' }))
        expect(props.onHistoricalSync).toHaveBeenCalledWith(1)

        openContextMenu(toggle)
        fireEvent.click(await findByRole('menuitem', { name: 'Mark All as Read' }))
        expect(props.onMarkAllRead).toHaveBeenCalledWith({ accountId: 1 })
    })

    test('순서 이동 함수를 넘기면 계정 메뉴에 위로 · 아래로 이동을 두고 끝에서는 비활성으로 둔다', async () => {
        const onMoveUp = mock()
        const onMoveDown = mock()
        const { getByRole, findByRole } = renderTree({
            onMoveUp,
            onMoveDown,
            canMoveUp: (accountId) => accountId !== 1,
            canMoveDown: (accountId) => accountId !== 2,
        })

        openContextMenu(within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Work' }))
        const moveUp = await findByRole('menuitem', { name: 'Move up' })
        expect(moveUp.getAttribute('aria-disabled')).toBe('true')
        fireEvent.click(await findByRole('menuitem', { name: 'Move down' }))

        expect(onMoveDown).toHaveBeenCalledWith(1)
        expect(onMoveUp).not.toHaveBeenCalled()
    })

    test('순서 이동 함수가 없으면 계정 메뉴에 이동 항목을 두지 않는다', async () => {
        const { getByRole, findByRole, queryByRole } = renderTree()

        openContextMenu(within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Work' }))
        await findByRole('menuitem', { name: 'Sync' })

        expect(queryByRole('menuitem', { name: 'Move up' })).toBeNull()
    })

    test('폴더 우클릭 메뉴의 모두 읽음은 그 폴더를 읽음 처리한다', async () => {
        const { getByRole, findByRole, props } = renderTree()

        openContextMenu(within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: /^Inbox/ }))
        fireEvent.click(await findByRole('menuitem', { name: 'Mark All as Read' }))

        expect(props.onMarkAllRead).toHaveBeenCalledWith({ folderId: 11 })
    })

    test('마지막 계정 묶음은 아래 선을 지워 사이드바 푸터 윗선과 겹치지 않게 한다', () => {
        const { getByRole } = renderTree()

        for (const email of ['work@example.com', 'home@example.com']) {
            expect(readAccountSection(getByRole, email).className).toContain('last:border-b-0')
        }
    })

    test('굵은 포인터에서 계정 행을 44px 로 높여 이웃 계정의 동기화 버튼 터치 영역이 겹치지 않게 한다', () => {
        const { getByRole } = renderTree({ openState: { 1: false, 2: false } })
        const row = within(readAccountSection(getByRole, 'work@example.com')).getByRole('button', { name: 'Sync now' }).closest('.h-9')

        expect(row?.className).toContain('pointer-coarse:h-11')
    })

    test('불러오는 동안 계정 묶음 모양의 스켈레톤만 보인다', () => {
        const { getByRole, queryByRole } = renderTree({ isLoading: true })

        expect(getByRole('status', { name: 'Loading...' })).toBeDefined()
        expect(queryByRole('region')).toBeNull()
    })

    test('계정이 없으면 빈 상태와 계정 추가 링크를 보인다', () => {
        const { getByText, getByRole } = renderTree({ accounts: [] })

        expect(getByText('No accounts yet')).toBeDefined()
        expect(getByRole('link', { name: 'Add account' }).getAttribute('href')).toBe('/en/mail/settings')
    })
})
