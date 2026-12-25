import { afterEach, describe, expect, jest, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { MessageRow, type MessageRowProps } from '@features/mail/message-row/message-row'
import { createMailboxFolder, createMailboxMessage } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const LONG_PRESS_MS = 500

const withProviders = (row: ReactElement) => (
    <MailIntlWrapper>
        <TooltipProvider>{row}</TooltipProvider>
    </MailIntlWrapper>
)

const requireElement = (element: Element | null) => {
    if (!element) throw new Error('찾는 요소가 없다')
    return element
}

const getStrip = (container: Element) => requireElement(container.querySelector('[data-slot="row-actions"]'))

const renderItem = (row: ReactElement) => render(withProviders(row))

const ROW_NAME = /John Doe, Test Subject/

const openContextMenu = (row: Element) => {
    fireEvent.pointerDown(row, { button: 2, ctrlKey: false })
    fireEvent.contextMenu(row)
}

const mockMessage = createMailboxMessage({
    snippet: 'This is a test snippet',
    fromAddress: { name: 'John Doe', address: 'john@example.com' },
    hasAttachments: true,
})

afterEach(cleanup)

describe('메일 한 줄', () => {
    test('마지막 행이면 아래 선을 지워 아래 경계와 겹치지 않게 한다', () => {
        const { getByRole, rerender } = renderItem(<MessageRow message={mockMessage} isSelected={false} onSelect={mock()} onStar={mock()} />)
        expect(requireElement(getByRole('button', { name: ROW_NAME }).parentElement).className).toContain('border-b')
        expect(requireElement(getByRole('button', { name: ROW_NAME }).parentElement).className).not.toContain('border-b-0')

        rerender(withProviders(<MessageRow message={mockMessage} isSelected={false} onSelect={mock()} onStar={mock()} isLastRow />))
        expect(requireElement(getByRole('button', { name: ROW_NAME }).parentElement).className).toContain('border-b-0')
    })

    test('보낸 사람, 제목, 미리보기를 보인다', () => {
        const { getByText } = renderItem(<MessageRow message={mockMessage} isSelected={false} onSelect={mock()} onStar={mock()} />)
        expect(getByText('John Doe')).toBeDefined()
        expect(getByText('Test Subject')).toBeDefined()
        expect(getByText('This is a test snippet')).toBeDefined()
    })

    test('행 전체를 덮는 버튼이 발신자 · 제목 · 읽음 상태를 이름으로 갖는다', () => {
        const { getByRole, rerender } = renderItem(<MessageRow message={mockMessage} isSelected={false} onSelect={mock()} onStar={mock()} />)
        expect(getByRole('button', { name: 'John Doe, Test Subject, unread' })).toBeDefined()

        rerender(withProviders(<MessageRow message={{ ...mockMessage, isRead: true }} isSelected={true} onSelect={mock()} onStar={mock()} />))
        const rowButton = getByRole('button', { name: 'John Doe, Test Subject' })
        expect(rowButton.getAttribute('aria-current')).toBe('true')
    })

    test('누르면 onSelect 를 호출한다', () => {
        const onSelect = mock()
        const { getByRole } = renderItem(<MessageRow message={mockMessage} isSelected={false} onSelect={onSelect} onStar={mock()} />)
        fireEvent.click(getByRole('button', { name: ROW_NAME }))
        expect(onSelect).toHaveBeenCalledWith(mockMessage)
    })

    test('별표를 누르면 메일을 열지 않고 onStar 만 호출한다', () => {
        const onStar = mock()
        const onSelect = mock()
        const { getByRole } = renderItem(<MessageRow message={mockMessage} isSelected={false} onSelect={onSelect} onStar={onStar} />)
        const starButton = getByRole('button', { name: 'Star' })
        expect(starButton.getAttribute('aria-pressed')).toBe('false')
        fireEvent.click(starButton)
        expect(onStar).toHaveBeenCalledWith(mockMessage)
        expect(onSelect).not.toHaveBeenCalled()
    })

    test('별표한 메일은 채운 별로 보인다', () => {
        const { getByRole } = renderItem(
            <MessageRow message={{ ...mockMessage, isStarred: true }} isSelected={false} onSelect={mock()} onStar={mock()} />,
        )
        const starButton = getByRole('button', { name: 'Unstar' })
        expect(starButton.getAttribute('aria-pressed')).toBe('true')
        expect(starButton.querySelector('svg')?.getAttribute('class')).toContain('text-signal')
    })

    test('첨부가 있으면 첨부 아이콘을 이름과 함께 표시한다', () => {
        const { getByRole, queryByRole, rerender } = renderItem(
            <MessageRow message={mockMessage} isSelected={false} onSelect={mock()} onStar={mock()} />,
        )
        expect(getByRole('img', { name: 'Has attachment' })).toBeDefined()

        rerender(
            withProviders(<MessageRow message={{ ...mockMessage, hasAttachments: false }} isSelected={false} onSelect={mock()} onStar={mock()} />),
        )
        expect(queryByRole('img', { name: 'Has attachment' })).toBeNull()
    })

    test('제목이 없으면 대신할 문구를 보인다', () => {
        const { getByText } = renderItem(
            <MessageRow message={{ ...mockMessage, subject: null }} isSelected={false} onSelect={mock()} onStar={mock()} />,
        )
        expect(getByText('(No subject)')).toBeDefined()
    })

    test('snippet에서 HTML 태그를 제거하여 표시한다', () => {
        const { getByText } = renderItem(
            <MessageRow
                message={{ ...mockMessage, snippet: 'Hello <br> World <div>test</div>' }}
                isSelected={false}
                onSelect={mock()}
                onStar={mock()}
            />,
        )
        expect(getByText('Hello World test')).toBeDefined()
    })

    describe('선택 모드', () => {
        test('선택 모드에서 그 메일을 가리키는 이름의 체크박스를 렌더링한다', () => {
            const { getByRole, queryByRole } = renderItem(
                <MessageRow
                    message={mockMessage}
                    isSelected={false}
                    onSelect={mock()}
                    onStar={mock()}
                    isSelectionMode={true}
                    isChecked={false}
                    onToggleSelect={mock()}
                />,
            )
            expect(getByRole('checkbox', { name: 'Select message from John Doe' })).toBeDefined()
            expect(queryByRole('checkbox', { name: 'Select all' })).toBeNull()
        })

        test('선택 모드가 아닐 때 안읽음 표식을 렌더링하고 읽은 메일에는 그리지 않는다', () => {
            const { container, rerender } = renderItem(
                <MessageRow message={mockMessage} isSelected={false} onSelect={mock()} onStar={mock()} isSelectionMode={false} />,
            )
            expect(container.querySelector('[data-unread="true"]')).not.toBeNull()
            expect(container.querySelector('[data-slot="unread-indicator"]')).not.toBeNull()
            expect(container.querySelector('.rounded-full')).toBeNull()

            rerender(withProviders(<MessageRow message={{ ...mockMessage, isRead: true }} isSelected={false} onSelect={mock()} onStar={mock()} />))
            expect(container.querySelector('[data-slot="unread-indicator"]')).toBeNull()
        })

        test('선택 모드에서 클릭 시 onToggleSelect를 호출한다', () => {
            const onToggleSelect = mock()
            const onSelect = mock()
            const { getByRole } = renderItem(
                <MessageRow
                    message={mockMessage}
                    isSelected={false}
                    onSelect={onSelect}
                    onStar={mock()}
                    isSelectionMode={true}
                    isChecked={false}
                    onToggleSelect={onToggleSelect}
                />,
            )
            fireEvent.click(getByRole('button', { name: ROW_NAME }))
            expect(onToggleSelect).toHaveBeenCalledWith(1)
            expect(onSelect).not.toHaveBeenCalled()
        })

        test('선택 모드가 아닐 때 클릭 시 onSelect를 호출한다', () => {
            const onToggleSelect = mock()
            const onSelect = mock()
            const { getByRole } = renderItem(
                <MessageRow
                    message={mockMessage}
                    isSelected={false}
                    onSelect={onSelect}
                    onStar={mock()}
                    isSelectionMode={false}
                    isChecked={false}
                    onToggleSelect={onToggleSelect}
                />,
            )
            fireEvent.click(getByRole('button', { name: ROW_NAME }))
            expect(onSelect).toHaveBeenCalledWith(mockMessage)
            expect(onToggleSelect).not.toHaveBeenCalled()
        })

        test('체크박스 직접 클릭 시 onToggleSelect를 한 번만 호출한다', () => {
            const onToggleSelect = mock()
            const { getByRole } = renderItem(
                <MessageRow
                    message={mockMessage}
                    isSelected={false}
                    onSelect={mock()}
                    onStar={mock()}
                    isSelectionMode={true}
                    isChecked={false}
                    onToggleSelect={onToggleSelect}
                />,
            )
            fireEvent.click(getByRole('checkbox', { name: 'Select message from John Doe' }))
            expect(onToggleSelect).toHaveBeenCalledTimes(1)
            expect(onToggleSelect).toHaveBeenCalledWith(1)
        })

        test('선택 모드에서는 호버 빠른 동작을 그리지 않는다', () => {
            const { container } = renderItem(
                <MessageRow
                    message={mockMessage}
                    isSelected={false}
                    onSelect={mock()}
                    onStar={mock()}
                    isSelectionMode={true}
                    onMarkReadToggle={mock()}
                    onDelete={mock()}
                />,
            )
            expect(container.querySelector('[data-slot="row-actions"]')).toBeNull()
        })
    })

    describe('컨텍스트 메뉴 / 호버 액션', () => {
        const moveTargets = [createMailboxFolder({ id: 2, name: 'Archive', type: 'archive' })]

        const actionProps = {
            message: mockMessage,
            isSelected: false,
            onSelect: mock(),
            onStar: mock(),
        }

        test('호버 액션에서 읽음 토글 버튼 클릭 시 onMarkReadToggle을 호출한다', () => {
            const onMarkReadToggle = mock()
            const { getByLabelText } = renderItem(<MessageRow {...actionProps} onMarkReadToggle={onMarkReadToggle} onDelete={mock()} />)
            fireEvent.click(getByLabelText('Mark as read'))
            expect(onMarkReadToggle).toHaveBeenCalledWith(mockMessage)
        })

        test('호버 액션은 행 끝 띠에 별표 · 보관 · 삭제를 함께 둔다', () => {
            const onStar = mock()
            const onArchive = mock()
            const onDelete = mock()
            const { container } = renderItem(
                <MessageRow {...actionProps} onStar={onStar} onMarkReadToggle={mock()} onArchive={onArchive} onDelete={onDelete} />,
            )
            const strip = getStrip(container)
            expect(strip.className).not.toContain('shadow')
            expect(strip.className).not.toContain('rounded')

            fireEvent.click(requireElement(strip.querySelector('button[aria-label="Star"]')))
            expect(onStar).toHaveBeenCalledWith(mockMessage)
            fireEvent.click(requireElement(strip.querySelector('button[aria-label="Archive"]')))
            expect(onArchive).toHaveBeenCalledWith(mockMessage)
            fireEvent.click(requireElement(strip.querySelector('button[aria-label="Delete"]')))
            expect(onDelete).toHaveBeenCalledWith(mockMessage)
        })

        test('호버 띠는 행 높이에 들어가는 만큼 버튼을 세로로 쌓고 넘치면 두 열로 나눈다', () => {
            const rowsOf = (props: Partial<MessageRowProps>) => {
                const { container, unmount } = renderItem(<MessageRow {...actionProps} onMarkReadToggle={mock()} {...props} />)
                const classes = getStrip(container).className.split(' ')
                unmount()
                return classes.find((name) => name.startsWith('grid-rows-'))
            }
            expect(rowsOf({ onDelete: mock() })).toBe('grid-rows-[repeat(3,auto)]')
            expect(rowsOf({ onArchive: mock(), onDelete: mock() })).toBe('grid-rows-[repeat(2,auto)]')
            expect(rowsOf({ onDelete: mock(), message: { ...mockMessage, snippet: null } })).toBe('grid-rows-[repeat(2,auto)]')
        })

        test('호버 띠는 display 를 바꾸지 않고 투명도로 숨겨 Tab 으로 행에서 띠 버튼으로 넘어갈 수 있다', () => {
            const { container } = renderItem(<MessageRow {...actionProps} onMarkReadToggle={mock()} onDelete={mock()} />)
            const stripClasses = getStrip(container).className.split(' ')
            expect(stripClasses).toContain('opacity-0')
            expect(stripClasses).toContain('pointer-events-none')
            expect(stripClasses).toContain('group-has-[:focus-visible]:opacity-100')
            expect(stripClasses).not.toContain('hidden')
        })

        test('처리 중이면 호버 띠에 버튼 대신 스피너를 보인다', () => {
            const { container } = renderItem(<MessageRow {...actionProps} onMarkReadToggle={mock()} onDelete={mock()} isActionPending={true} />)
            const strip = getStrip(container)
            expect(strip.querySelector('[data-slot="spinner"]')).not.toBeNull()
            expect(strip.querySelector('button')).toBeNull()
        })

        test('스와이프를 켜면 뒤 배경에 읽음 토글과 보관함이 없을 때 삭제를 토큰 색으로 준비하고 컨텍스트 메뉴는 두지 않는다', () => {
            const { getByText, container } = renderItem(
                <MessageRow {...actionProps} onMarkReadToggle={mock()} onDelete={mock()} isSwipeable={true} hasContextMenu={false} />,
            )
            expect(requireElement(getByText('Mark as read').parentElement).className).toContain('bg-primary')
            const deleteBackground = requireElement(getByText('Delete', { selector: 'span' }).parentElement)
            expect(deleteBackground.className).toContain('bg-destructive')
            expect(deleteBackground.className).toContain('text-destructive-foreground')
            expect(container.querySelector('[data-state][data-selected]')).toBeNull()
        })

        test('스와이프를 켜면 가로 끌기를 브라우저 스크롤에 넘기지 않도록 행이 세로 이동만 허용한다', () => {
            const swipeItem = renderItem(<MessageRow {...actionProps} onMarkReadToggle={mock()} onDelete={mock()} isSwipeable={true} />)
            expect(requireElement(swipeItem.getByRole('button', { name: ROW_NAME }).parentElement).className).toContain('touch-pan-y')
            swipeItem.unmount()

            const plainItem = renderItem(<MessageRow {...actionProps} onMarkReadToggle={mock()} onDelete={mock()} isSwipeable={false} />)
            expect(requireElement(plainItem.getByRole('button', { name: ROW_NAME }).parentElement).className).not.toContain('touch-pan-y')
        })

        test('우클릭 컨텍스트 메뉴에서 답장/이동/삭제를 노출한다', async () => {
            const { getByRole, getByText } = renderItem(
                <MessageRow
                    {...actionProps}
                    onReply={mock()}
                    onMarkReadToggle={mock()}
                    onDelete={mock()}
                    onMove={mock()}
                    moveTargets={moveTargets}
                />,
            )
            openContextMenu(getByRole('button', { name: ROW_NAME }))
            await waitFor(() => expect(getByText('Reply')).toBeDefined())
            expect(getByText('Move to folder')).toBeDefined()
            expect(getByRole('menuitem', { name: 'Delete' })).toBeDefined()
        })

        test('컨텍스트 메뉴 삭제 클릭 시 onDelete를 호출한다', async () => {
            const onDelete = mock()
            const { getByRole } = renderItem(<MessageRow {...actionProps} onMarkReadToggle={mock()} onDelete={onDelete} />)
            openContextMenu(getByRole('button', { name: ROW_NAME }))
            await waitFor(() => expect(getByRole('menuitem', { name: 'Delete' })).toBeDefined())
            const deleteItem = getByRole('menuitem', { name: 'Delete' })
            expect(deleteItem.className).toContain('text-destructive')
            fireEvent.click(deleteItem)
            expect(onDelete).toHaveBeenCalledWith(mockMessage)
        })

        test('컨텍스트 메뉴 폴더로 이동 하위 메뉴에서 폴더를 고르면 onMove를 호출한다', async () => {
            const onMove = mock()
            const { getByRole, getByText } = renderItem(
                <MessageRow {...actionProps} onMarkReadToggle={mock()} onMove={onMove} moveTargets={moveTargets} />,
            )
            openContextMenu(getByRole('button', { name: ROW_NAME }))
            await waitFor(() => expect(getByText('Move to folder')).toBeDefined())
            const subTrigger = requireElement(getByText('Move to folder').closest('[data-slot="context-menu-sub-trigger"]'))
            fireEvent.pointerMove(subTrigger, { pointerType: 'mouse' })
            fireEvent.keyDown(subTrigger, { key: 'ArrowRight' })
            await waitFor(() => expect(getByRole('menuitem', { name: 'Archive' })).toBeDefined())
            fireEvent.click(getByRole('menuitem', { name: 'Archive' }))
            expect(onMove).toHaveBeenCalledWith(mockMessage, moveTargets[0])
        })
    })

    describe('손짓이 서로 막지 않는다', () => {
        const createGestureProps = (): MessageRowProps => ({
            message: mockMessage,
            isSelected: false,
            onSelect: mock(),
            onStar: mock(),
            onLongPress: mock(),
            onMarkReadToggle: mock(),
            onDelete: mock(),
        })

        const press = (button: number, props: MessageRowProps) => {
            const row = renderItem(<MessageRow {...props} />).getByRole('button', { name: ROW_NAME })
            jest.useFakeTimers()
            try {
                fireEvent.pointerDown(row, { button, pointerType: 'mouse' })
                jest.advanceTimersByTime(LONG_PRESS_MS)
            } finally {
                jest.useRealTimers()
            }
        }

        test('왼쪽 버튼을 길게 누르면 선택을 시작하고 오른쪽 버튼을 길게 누르면 시작하지 않는다', () => {
            const primaryProps = createGestureProps()
            press(0, primaryProps)
            expect(primaryProps.onLongPress).toHaveBeenCalledWith(mockMessage.id)
            cleanup()

            const secondaryProps = createGestureProps()
            press(2, secondaryProps)
            expect(secondaryProps.onLongPress).not.toHaveBeenCalled()
        })

        test('왼쪽으로 밀면 지우고 메일을 열지 않는다', () => {
            const props = createGestureProps()
            const row = renderItem(<MessageRow {...props} isSwipeable />).getByRole('button', { name: ROW_NAME })
            fireEvent.pointerDown(row, { pointerType: 'touch', clientX: 200, clientY: 10 })
            fireEvent.pointerMove(row, { pointerType: 'touch', clientX: 100, clientY: 10 })
            fireEvent.pointerUp(row, { pointerType: 'touch' })
            fireEvent.click(row)
            expect(props.onDelete).toHaveBeenCalledWith(mockMessage)
            expect(props.onSelect).not.toHaveBeenCalled()
        })

        test('누르는 사이에 선택 모드가 되면 이어서 밀어도 지우지 않는다', () => {
            const props = createGestureProps()
            const { getByRole, rerender } = renderItem(<MessageRow {...props} isSwipeable />)
            fireEvent.pointerDown(getByRole('button', { name: ROW_NAME }), { pointerType: 'touch', clientX: 200, clientY: 10 })
            rerender(withProviders(<MessageRow {...props} isSwipeable isSelectionMode />))
            const row = getByRole('button', { name: ROW_NAME })
            fireEvent.pointerMove(row, { pointerType: 'touch', clientX: 100, clientY: 10 })
            fireEvent.pointerUp(row, { pointerType: 'touch' })
            expect(props.onDelete).not.toHaveBeenCalled()
        })
    })

    test('검색어를 대소문자와 특수 문자에 상관없이 강조한다', () => {
        const { container } = renderItem(
            <MessageRow
                message={{ ...mockMessage, subject: 'Price (USD) test' }}
                isSelected={false}
                onSelect={mock()}
                onStar={mock()}
                highlightQuery='(usd) john'
            />,
        )
        expect([...container.querySelectorAll('mark')].map(({ textContent }) => textContent)).toEqual(['John', '(USD)'])
    })
})
