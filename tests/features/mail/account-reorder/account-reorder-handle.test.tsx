import { describe, expect, mock, test } from 'bun:test'
import { render, fireEvent } from '@testing-library/react'
import { AccountReorderHandle } from '@features/mail/account-reorder/account-reorder-handle'
import { SortableList, type SortableListAnnouncements } from '@shared/mail/ui/sortable-list'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const createHandleProps = () => ({
    'ref': mock(),
    'listeners': { onMouseDown: mock() },
    'onKeyDownCapture': mock(),
    'aria-describedby': 'reorder-hint',
    'aria-disabled': false,
    'aria-pressed': undefined,
})

const ANNOUNCEMENTS: SortableListAnnouncements = {
    instructions: 'hint',
    onPickUp: () => 'picked',
    onMove: () => 'moved',
    onDrop: () => 'dropped',
    onCancel: () => 'cancelled',
}

describe('AccountReorderHandle', () => {
    test('표시 이름으로 접근성 이름을 만들고 정렬 목록이 준 속성을 버튼에 붙인다', () => {
        const handleProps = createHandleProps()
        const { getByRole } = render(
            <MailIntlWrapper>
                <AccountReorderHandle account={{ displayName: 'Work', email: 'work@example.com' }} handleProps={handleProps} className='w-9' />
            </MailIntlWrapper>,
        )
        const button = getByRole('button', { name: 'Reorder Work' })
        expect(button.getAttribute('type')).toBe('button')
        expect(button.getAttribute('aria-describedby')).toBe('reorder-hint')
        expect(button.className).toContain('cursor-grab')
        expect(button.className).toContain('touch-none')
        expect(button.className).toContain('focus-visible:ring-inset')
        expect(button.className).toContain('w-9')
        expect(handleProps.ref).toHaveBeenCalledWith(button)

        fireEvent.mouseDown(button)
        fireEvent.keyDown(button, { key: 'ArrowDown' })
        expect(handleProps.listeners.onMouseDown).toHaveBeenCalledTimes(1)
        expect(handleProps.onKeyDownCapture).toHaveBeenCalledTimes(1)
    })

    test('표시 이름이 없으면 이메일로 접근성 이름을 만든다', () => {
        const { getByRole } = render(
            <MailIntlWrapper>
                <AccountReorderHandle account={{ displayName: null, email: 'home@example.com' }} handleProps={createHandleProps()} />
            </MailIntlWrapper>,
        )
        expect(getByRole('button', { name: 'Reorder home@example.com' })).toBeDefined()
    })

    test('정렬 목록 안에서 손잡이의 화살표 키가 onReorder 로 이어진다', () => {
        const accounts = [createMailboxAccount({ id: 1, displayName: 'Work' }), createMailboxAccount({ id: 2, displayName: 'Home' })]
        const onReorder = mock()
        const { getByRole } = render(
            <MailIntlWrapper>
                <SortableList
                    items={accounts}
                    onReorder={onReorder}
                    announcements={ANNOUNCEMENTS}
                    renderItem={(account, { itemProps, handleProps }) => (
                        <div {...itemProps}>
                            <AccountReorderHandle account={account} handleProps={handleProps} />
                            {account.email}
                        </div>
                    )}
                />
            </MailIntlWrapper>,
        )

        fireEvent.keyDown(getByRole('button', { name: 'Reorder Home' }), { key: 'ArrowUp', code: 'ArrowUp' })

        expect(onReorder).toHaveBeenCalledWith([2, 1])
    })
})
