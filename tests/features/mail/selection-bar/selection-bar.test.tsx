import { afterEach, describe, expect, mock, test } from 'bun:test'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { FC, PropsWithChildren } from 'react'
import { SelectionBar, type SelectionBarProps } from '@features/mail/selection-bar/selection-bar'
import { createMailboxFolder } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const INITIAL_WIDTH_PX = window.innerWidth
const COMPACT_WIDTH_PX = 390
const WIDE_WIDTH_PX = 1280

const INBOX = createMailboxFolder({ id: 1, name: 'Inbox', type: 'inbox' })
const ARCHIVE = createMailboxFolder({ id: 2, name: 'Archive', type: 'archive' })

const resizeTo = (width: number) => {
    Object.assign(window, { innerWidth: width })
    window.dispatchEvent(new Event('resize'))
}

const Wrapper: FC<PropsWithChildren> = ({ children }) => (
    <MailIntlWrapper>
        <TooltipProvider>{children}</TooltipProvider>
    </MailIntlWrapper>
)

const renderBar = ({
    width = WIDE_WIDTH_PX,
    ...changes
}: Partial<Pick<SelectionBarProps, 'selectedCount' | 'folders' | 'isBusy' | 'isSelectAllFocused'>> & { width?: number } = {}) => {
    resizeTo(width)
    const props = {
        selectedCount: 3,
        totalCount: 8,
        folders: [INBOX, ARCHIVE],
        currentFolderId: INBOX.id,
        onClear: mock(),
        onSelectAll: mock(),
        onMarkRead: mock(),
        onMarkUnread: mock(),
        onStar: mock(),
        onUnstar: mock(),
        onMove: mock(),
        onDelete: mock(),
        ...changes,
    }
    render(<SelectionBar {...props} />, { wrapper: Wrapper })
    return props
}

const getCell = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })

const openMenu = (name: string) => fireEvent.pointerDown(getCell(name), { button: 0, ctrlKey: false })

afterEach(() => {
    cleanup()
    resizeTo(INITIAL_WIDTH_PX)
})

describe('선택 막대', () => {
    test('고른 수와 일부만 고른 상태를 보이고 체크박스는 모두 고른다', () => {
        const { onSelectAll, onClear } = renderBar()
        const checkbox = screen.getByRole('checkbox', { name: 'Select all' })
        expect(screen.getByText('3 selected')).toBeDefined()
        expect(checkbox.getAttribute('data-state')).toBe('indeterminate')

        fireEvent.click(checkbox)
        expect(onSelectAll).toHaveBeenCalledTimes(1)
        expect(onClear).not.toHaveBeenCalled()
    })

    test('모두 골랐으면 체크박스가 선택을 푼다', () => {
        const { onSelectAll, onClear } = renderBar({ selectedCount: 8 })
        const checkbox = screen.getByRole('checkbox', { name: 'Select all' })
        expect(checkbox.getAttribute('data-state')).toBe('checked')

        fireEvent.click(checkbox)
        expect(onClear).toHaveBeenCalledTimes(1)
        expect(onSelectAll).not.toHaveBeenCalled()
    })

    test.each([
        ['Read', 'onMarkRead'],
        ['Unread', 'onMarkUnread'],
        ['Star', 'onStar'],
        ['Unstar', 'onUnstar'],
        ['Delete', 'onDelete'],
        ['Close', 'onClear'],
    ] as const)('%s 칸은 %s 만 부른다', (name, handler) => {
        const props = renderBar()
        fireEvent.click(getCell(name))

        const handlers = ['onMarkRead', 'onMarkUnread', 'onStar', 'onUnstar', 'onDelete', 'onClear', 'onSelectAll', 'onMove'] as const
        expect(handlers.filter((key) => props[key].mock.calls.length > 0)).toEqual([handler])
    })

    test('폴더 칸은 지금 폴더를 뺀 목록에서 고른 폴더를 넘긴다', async () => {
        const { onMove } = renderBar()
        openMenu('Move to folder')

        const target = await screen.findByRole('menuitem', { name: 'Archive' })
        expect(screen.queryByRole('menuitem', { name: 'Inbox' })).toBeNull()
        fireEvent.click(target)
        expect(onMove.mock.calls).toEqual([[ARCHIVE]])
    })

    test('옮길 폴더가 없으면 안내를 보인다', async () => {
        renderBar({ folders: [INBOX] })
        openMenu('Move to folder')

        const notice = await screen.findByRole('menuitem')
        expect(notice.getAttribute('aria-disabled')).toBe('true')
    })

    test('처리하는 동안 닫기만 누를 수 있다', () => {
        renderBar({ isBusy: true })

        for (const name of ['Read', 'Unread', 'Star', 'Unstar', 'Move to folder', 'More', 'Delete']) expect(getCell(name).disabled).toBe(true)
        expect(getCell('Close').disabled).toBe(false)
        expect(screen.getByLabelText('Loading...')).toBeDefined()
    })

    test('목록이 좁으면 별표와 이동 칸 대신 더보기 칸을 쓴다', () => {
        renderBar()

        expect(document.querySelector('[data-slot=selection-bar]')?.className).toContain('@container')
        for (const name of ['Star', 'Unstar', 'Move to folder']) expect(getCell(name).className).toContain('hidden')
        for (const name of ['Star', 'Unstar', 'Move to folder']) expect(getCell(name).className).toContain('@sm:inline-flex')
        expect(getCell('More').className).toContain('@sm:hidden')
    })

    test('더보기 메뉴의 하위 메뉴로 폴더를 옮긴다', async () => {
        const { onMove } = renderBar()
        openMenu('More')
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Move to folder' }))
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))

        expect(onMove.mock.calls).toEqual([[ARCHIVE]])
    })

    test('좁은 화면에서는 별표와 폴더가 더보기 메뉴에 바로 나온다', async () => {
        const { onMove } = renderBar({ width: COMPACT_WIDTH_PX })
        for (const name of ['Star', 'Unstar', 'Move to folder']) expect(screen.queryByRole('button', { name })).toBeNull()

        openMenu('More')
        const target = await screen.findByRole('menuitem', { name: 'Archive' })
        expect(screen.getAllByRole('menuitem').map(({ textContent }) => textContent)).toEqual(['Star', 'Unstar', 'Archive'])
        fireEvent.click(target)
        expect(onMove.mock.calls).toEqual([[ARCHIVE]])
    })

    test.each([
        ['Star', 'onStar'],
        ['Unstar', 'onUnstar'],
    ] as const)('더보기 메뉴의 %s 는 %s 를 부른다', async (name, handler) => {
        const props = renderBar({ width: COMPACT_WIDTH_PX })
        openMenu('More')
        fireEvent.click(await screen.findByRole('menuitem', { name }))

        expect(props[handler]).toHaveBeenCalledTimes(1)
    })

    test('요청하면 처음에 전체 선택 체크박스에 초점을 둔다', () => {
        renderBar({ isSelectAllFocused: true })

        expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Select all' }))
    })
})
