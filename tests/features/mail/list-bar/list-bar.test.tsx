import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { ListBar, type ListBarProps } from '@features/mail/list-bar/list-bar'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderBar = (props: Partial<ListBarProps> = {}) =>
    render(<ListBar title='Inbox' totalCount={3} onSelectAll={mock()} {...props} />, { wrapper: MailIntlWrapper })

afterEach(cleanup)

describe('목록 머리', () => {
    test('폴더 이름을 제목으로, 안읽음 수를 함께 표시한다', () => {
        const { getByRole, getByText } = renderBar({ unreadCount: 4 })
        expect(getByRole('heading', { level: 2, name: 'Inbox' })).toBeDefined()
        expect(getByText('4 unread').className).toContain('tabular-nums')
    })

    test('안읽음 수가 0 이면 표시하지 않는다', () => {
        const { queryByText } = renderBar({ unreadCount: 0 })
        expect(queryByText(/unread/)).toBeNull()
    })

    test('제목이 없으면 제목 요소를 그리지 않는다', () => {
        const { queryByRole } = renderBar({ title: undefined })
        expect(queryByRole('heading')).toBeNull()
    })

    test('전체 선택 체크박스를 누르면 onSelectAll 을 호출한다', () => {
        const onSelectAll = mock()
        const { getByRole } = renderBar({ onSelectAll })
        const checkbox = getByRole('checkbox', { name: 'Select all' })
        expect(checkbox.getAttribute('data-state')).toBe('unchecked')
        fireEvent.click(checkbox)
        expect(onSelectAll).toHaveBeenCalledTimes(1)
    })

    test('메일이 없으면 전체 선택 체크박스를 비활성화한다', () => {
        const onSelectAll = mock()
        const { getByRole } = renderBar({ totalCount: 0, onSelectAll })
        const checkbox = getByRole('checkbox', { name: 'Select all' })
        expect(checkbox.hasAttribute('disabled')).toBe(true)
        fireEvent.click(checkbox)
        expect(onSelectAll).not.toHaveBeenCalled()
    })

    test('40px 서브 바 높이 토큰과 아래쪽 경계선 하나만 갖는다', () => {
        const { container } = renderBar()
        const bar = container.firstElementChild
        expect(bar?.className).toContain('h-sub-bar')
        expect(bar?.className).toContain('border-b')
        expect(bar?.className).not.toContain('border-t')
    })

    test('isSelectAllFocused 이면 마운트될 때 전체 선택 체크박스에 포커스를 둔다', () => {
        const { getByRole } = renderBar({ isSelectAllFocused: true })
        expect(document.activeElement).toBe(getByRole('checkbox', { name: 'Select all' }))
    })
})
