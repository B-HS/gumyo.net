import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { AccountRail } from '@features/mail/account-rail/account-rail'
import { createMailboxAccount, createMailboxFolder } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const WORK = createMailboxAccount({ id: 1, displayName: 'work', email: 'work@example.com' })
const HOME = createMailboxAccount({ id: 2, displayName: null, email: 'home@example.com' })

const FOLDERS = {
    1: [
        createMailboxFolder({ id: 12, accountId: 1, name: 'Sent', type: 'sent', unreadCount: 0 }),
        createMailboxFolder({ id: 11, accountId: 1, name: 'INBOX', type: 'inbox', unreadCount: 5 }),
    ],
    2: [createMailboxFolder({ id: 21, accountId: 2, name: 'INBOX', type: 'inbox', unreadCount: 0 })],
}

type RailProps = ComponentProps<typeof AccountRail>

const renderRail = (overrides: Partial<RailProps> = {}) => {
    const props: RailProps = {
        accounts: [WORK, HOME],
        foldersByAccount: FOLDERS,
        currentAccountId: 1,
        selectedFolderId: 11,
        starredAccountId: undefined,
        onAccountSwitch: mock(),
        onFolderSelect: mock(),
        onStarredSelect: mock(),
        ...overrides,
    }
    const view = render(
        <MailIntlWrapper>
            <AccountRail {...props} />
        </MailIntlWrapper>,
    )
    return { ...view, props }
}

describe('AccountRail', () => {
    test('계정마다 이니셜 버튼을 두고 이메일과 안읽음 수를 접근성 이름에 넣는다', () => {
        const { getByRole, props } = renderRail()
        const accounts = getByRole('group', { name: 'Accounts' })
        const work = within(accounts).getByRole('button', { name: 'work@example.com, 5 unread messages' })
        const home = within(accounts).getByRole('button', { name: 'home@example.com, no unread messages' })

        expect(work.textContent).toBe('W5')
        expect(work.getAttribute('aria-current')).toBe('true')
        expect(home.textContent).toBe('H')
        expect(home.getAttribute('aria-current')).toBeNull()

        fireEvent.click(home)
        expect(props.onAccountSwitch).toHaveBeenCalledWith(2)
    })

    test('안읽음이 100개를 넘으면 표식을 99+ 로 줄인다', () => {
        const { getByRole } = renderRail({
            foldersByAccount: { ...FOLDERS, 1: [createMailboxFolder({ id: 11, accountId: 1, type: 'inbox', unreadCount: 120 })] },
        })

        expect(getByRole('button', { name: 'work@example.com, 120 unread messages' }).textContent).toBe('W99+')
    })

    test('현재 계정의 폴더와 별표 항목을 아이콘 버튼으로 두고 고르면 선택 동작을 부른다', () => {
        const { getByRole, props } = renderRail()
        const folders = getByRole('group', { name: 'work@example.com' })
        const names = within(folders)
            .getAllByRole('button')
            .map((button) => button.getAttribute('aria-label'))

        expect(names).toEqual(['Inbox', 'Starred', 'Sent'])
        expect(within(folders).getByRole('button', { name: 'Inbox' }).getAttribute('aria-current')).toBe('page')

        fireEvent.click(within(folders).getByRole('button', { name: 'Sent' }))
        expect(props.onFolderSelect).toHaveBeenCalledWith(FOLDERS[1][0])

        fireEvent.click(within(folders).getByRole('button', { name: 'Starred' }))
        expect(props.onStarredSelect).toHaveBeenCalledWith(1)
    })

    test('불러오는 중에는 스켈레톤, 실패하면 경고와 다시 시도를 보인다', () => {
        const loading = renderRail({ isLoading: true })
        expect(loading.getByRole('status', { name: 'Loading...' })).toBeDefined()
        loading.unmount()

        const onRetry = mock()
        const { getByRole } = renderRail({ isError: true, onRetry })
        const alert = getByRole('alert')

        expect(alert.textContent).toContain("Couldn't load accounts")
        fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
        expect(onRetry).toHaveBeenCalledTimes(1)
    })

    test('계정이 없으면 계정 추가 링크 하나만 둔다', () => {
        const { getByRole, queryByRole } = renderRail({ accounts: [], currentAccountId: undefined })

        expect(getByRole('link', { name: 'Add account' }).getAttribute('href')).toBe('/en/mail/settings')
        expect(queryByRole('group')).toBeNull()
    })
})
