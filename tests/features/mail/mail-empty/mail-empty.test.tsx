import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MailEmpty, type MailEmptyProps } from '@features/mail/mail-empty/mail-empty'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderEmpty = (props: MailEmptyProps) => render(<MailEmpty {...props} />, { wrapper: MailIntlWrapper })

afterEach(cleanup)

describe('메일의 빈 화면', () => {
    test.each([
        ['no-selection', 'No message selected', 'Select a message to view its contents'],
        ['empty-folder', 'No messages', 'This folder is empty'],
    ] as const)('%s 의 문구를 보이고 동작을 넘기지 않으면 버튼이 없다', (type, title, description) => {
        renderEmpty({ type })

        expect(screen.getByText(title)).toBeDefined()
        expect(screen.getByText(description)).toBeDefined()
        expect(screen.queryByRole('button')).toBeNull()
    })

    test('계정이 없으면 설정으로 가는 링크를 둔다', () => {
        renderEmpty({ type: 'no-account' })

        expect(screen.getByText('No accounts yet')).toBeDefined()
        expect(screen.getByRole('link', { name: 'Add account' }).getAttribute('href')).toBe('/en/mail/settings')
    })

    test('새 메일 버튼은 onCompose 를 부른다', () => {
        const onCompose = mock()
        renderEmpty({ type: 'no-selection', onCompose })

        fireEvent.click(screen.getByRole('button', { name: 'Compose a new message' }))
        expect(onCompose).toHaveBeenCalledTimes(1)
    })

    test('지금 동기화 버튼은 onSync 를 부르고 동기화 중에는 눌러도 부르지 않는다', () => {
        const onSync = mock()
        const { rerender } = renderEmpty({ type: 'empty-folder', onSync })
        fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))
        expect(onSync).toHaveBeenCalledTimes(1)

        rerender(<MailEmpty type='empty-folder' onSync={onSync} isSyncing />)
        fireEvent.click(screen.getByRole('button', { name: /Sync now/ }))
        expect(onSync).toHaveBeenCalledTimes(1)
    })

    test('남는 높이를 채우고 className 을 받는다', () => {
        const { container } = renderEmpty({ type: 'empty-folder', className: 'bg-background' })

        expect(container.firstElementChild?.className).toContain('flex-1')
        expect(container.firstElementChild?.className).toContain('bg-background')
    })
})
