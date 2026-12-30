import { describe, expect, it, mock } from 'bun:test'
import { fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { MessageHeader } from '@features/mail/message-header/message-header'
import { createMailboxFolder, createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderWithProviders = (ui: ReactElement) => {
    return render(
        <MailIntlWrapper>
            <TooltipProvider>{ui}</TooltipProvider>
        </MailIntlWrapper>,
    )
}

const openMenu = (trigger: HTMLElement) => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })
    fireEvent.pointerUp(trigger, { button: 0 })
    fireEvent.click(trigger)
}

describe('MessageHeader', () => {
    const defaultProps = {
        message: createMailboxMessageDetail(),
    }

    it('보낸 사람의 이름과 주소를 보여 준다', () => {
        const { getByText } = renderWithProviders(<MessageHeader {...defaultProps} />)
        expect(getByText('Alice')).toBeDefined()
        expect(getByText('alice@example.com')).toBeDefined()
    })

    it('보낸 사람이 없으면 알 수 없음으로 보인다', () => {
        const message = createMailboxMessageDetail({ fromAddress: null })
        const { getByText } = renderWithProviders(<MessageHeader {...defaultProps} message={message} />)
        expect(getByText('Unknown')).toBeDefined()
    })

    it('이름이 비면 주소를 보여 준다', () => {
        const message = createMailboxMessageDetail({
            fromAddress: { name: '', address: 'sender@example.com' },
        })
        const { getAllByText } = renderWithProviders(<MessageHeader {...defaultProps} message={message} />)
        expect(getAllByText('sender@example.com').length).toBeGreaterThanOrEqual(1)
    })

    it('제목이 없으면 제목 없음으로 보인다', () => {
        const message = createMailboxMessageDetail({ subject: null })
        const { getByText } = renderWithProviders(<MessageHeader {...defaultProps} message={message} />)
        expect(getByText('(No subject)')).toBeDefined()
    })

    it('단일 메일 머리는 제목을 h2 로 그리고 동작 버튼은 서브 바에 맡긴다', () => {
        const message = createMailboxMessageDetail({ subject: 'Important Message' })
        const { getByRole, queryByRole } = renderWithProviders(
            <MessageHeader {...defaultProps} message={message} onReply={mock()} onDelete={mock()} onStar={mock()} />,
        )
        expect(getByRole('heading', { level: 2, name: 'Important Message' })).toBeDefined()
        expect(queryByRole('button')).toBeNull()
    })

    it('받는 사람을 모두 보여 준다', () => {
        const message = createMailboxMessageDetail({
            toAddresses: [
                { name: 'Bob', address: 'bob@example.com' },
                { name: 'Charlie', address: 'charlie@example.com' },
            ],
        })
        const { getByText } = renderWithProviders(<MessageHeader {...defaultProps} message={message} />)
        expect(getByText(/Bob, Charlie/)).toBeDefined()
    })

    it('참조를 보여 준다', () => {
        const message = createMailboxMessageDetail({
            ccAddresses: [{ name: 'David', address: 'david@example.com' }],
        })
        const { getByText } = renderWithProviders(<MessageHeader {...defaultProps} message={message} />)
        expect(getByText(/David/)).toBeDefined()
    })

    it('받은 날짜를 time 요소로 보여 준다', () => {
        const message = createMailboxMessageDetail({ receivedAt: '2026-01-15T10:00:00Z' })
        const { container } = renderWithProviders(<MessageHeader {...defaultProps} message={message} />)
        expect(container.querySelector('time')?.getAttribute('dateTime')).toBe('2026-01-15T19:00:00+09:00')
        expect(container.querySelector('time')?.textContent).toBe('2026.01.15 19:00')
    })

    describe('스레드 항목 머리 (onCollapse)', () => {
        const threadProps = {
            message: createMailboxMessageDetail({ subject: 'Thread subject' }),
            onCollapse: mock(),
        }

        it('제목을 그리지 않고 발신자 블록을 펼침 상태의 접기 버튼으로 감싼다', () => {
            const onCollapse = mock()
            const { getByRole, queryByText } = renderWithProviders(<MessageHeader {...threadProps} onCollapse={onCollapse} />)
            expect(queryByText('Thread subject')).toBeNull()
            const collapseButton = getByRole('button', { name: /Alice/ })
            expect(collapseButton.getAttribute('aria-expanded')).toBe('true')
            fireEvent.click(collapseButton)
            expect(onCollapse).toHaveBeenCalledTimes(1)
        })

        it('답장 버튼을 누르면 onReply 를 부른다', () => {
            const onReply = mock()
            const { getByLabelText } = renderWithProviders(<MessageHeader {...threadProps} onReply={onReply} />)
            fireEvent.click(getByLabelText('Reply'))
            expect(onReply).toHaveBeenCalledTimes(1)
        })

        it('별표 버튼을 누르면 onStar 를 부른다', () => {
            const onStar = mock()
            const { getByLabelText } = renderWithProviders(<MessageHeader {...threadProps} onStar={onStar} />)
            const starBtn = getByLabelText('Star')
            expect(starBtn.getAttribute('aria-pressed')).toBe('false')
            fireEvent.click(starBtn)
            expect(onStar).toHaveBeenCalledTimes(1)
        })

        it('별표된 메일은 별표 버튼이 눌린 상태로 보인다', () => {
            const message = createMailboxMessageDetail({ isStarred: true })
            const { getByLabelText } = renderWithProviders(<MessageHeader {...threadProps} message={message} onStar={mock()} />)
            expect(getByLabelText('Star').getAttribute('aria-pressed')).toBe('true')
        })

        it('onStar 가 없으면 별표 버튼을 그리지 않는다', () => {
            const { queryByLabelText } = renderWithProviders(<MessageHeader {...threadProps} />)
            expect(queryByLabelText('Star')).toBeNull()
        })

        it('더보기 메뉴에서 전달 · 삭제 · 안읽음 · 보관 · 스팸 · 폴더 이동을 고를 수 있다', async () => {
            const handlers = {
                onForward: mock(),
                onDelete: mock(),
                onMarkUnread: mock(),
                onArchive: mock(),
                onMoveToSpam: mock(),
                onMove: mock(),
            }
            const target = createMailboxFolder({ id: 9, name: 'Projects', type: 'custom' })
            const { getByLabelText, findByRole, getByRole } = renderWithProviders(
                <MessageHeader {...threadProps} {...handlers} moveTargets={[target]} />,
            )

            const select = async (name: string) => {
                openMenu(getByLabelText('More'))
                fireEvent.click(await findByRole('menuitem', { name }))
            }

            await select('Forward')
            expect(handlers.onForward).toHaveBeenCalledTimes(1)
            await select('Delete')
            expect(handlers.onDelete).toHaveBeenCalledTimes(1)
            await select('Mark as unread')
            expect(handlers.onMarkUnread).toHaveBeenCalledTimes(1)
            await select('Archive')
            expect(handlers.onArchive).toHaveBeenCalledTimes(1)
            await select('Move to spam')
            expect(handlers.onMoveToSpam).toHaveBeenCalledTimes(1)

            openMenu(getByLabelText('More'))
            fireEvent.click(await findByRole('menuitem', { name: 'Move to folder' }))
            await waitFor(() => expect(getByRole('menuitem', { name: 'Projects' })).toBeDefined())
            fireEvent.click(getByRole('menuitem', { name: 'Projects' }))
            expect(handlers.onMove).toHaveBeenCalledWith(target)
        })
    })
})
