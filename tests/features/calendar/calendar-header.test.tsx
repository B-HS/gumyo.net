import { expect, mock, test } from 'bun:test'
import { fireEvent, screen, within } from '@testing-library/react'
import { CalendarHeader } from '@features/calendar/calendar-header/calendar-header'
import { renderWithCalendar } from '@tests/support/calendar/render-with-calendar'

const readMonth = () => screen.getByRole('heading', { level: 1 }).textContent

test('달을 옮기면 제목의 숫자와 읽는 이름이 바뀐다', () => {
    const { update } = renderWithCalendar(<CalendarHeader onOpenMenu={mock()} ai={null} account={null} />)
    expect(readMonth()).toBe('2026.122026년 12월')

    update({ month: '2027-01-01' })

    expect(readMonth()).toBe('2027.012027년 1월')
})

test('달력 이동 막대의 세 버튼이 오늘과 앞뒤 달로 옮긴다', () => {
    const { calendar } = renderWithCalendar(<CalendarHeader onOpenMenu={mock()} ai={null} account={null} />)
    const buttons = within(screen.getByRole('toolbar', { name: '달력 이동' })).getAllByRole('button')
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['오늘', '이전 달', '다음 달'])

    buttons.forEach((button) => fireEvent.click(button))

    expect(calendar.showToday).toHaveBeenCalledTimes(1)
    expect(calendar.showMonth).toHaveBeenNthCalledWith(1, -1)
    expect(calendar.showMonth).toHaveBeenNthCalledWith(2, 1)
})

test('AI 칸은 켜진 제공자가 있을 때만 있고 열린 상태를 알린다', () => {
    const onToggle = mock()
    const { unmount } = renderWithCalendar(<CalendarHeader onOpenMenu={mock()} ai={null} account={null} />)
    expect(screen.queryByRole('button', { name: 'AI 어시스턴트' })).toBeNull()
    unmount()

    renderWithCalendar(<CalendarHeader onOpenMenu={mock()} ai={{ isOpen: true, onToggle }} account={null} />)
    const button = screen.getByRole('button', { name: 'AI 어시스턴트' })
    fireEvent.click(button)

    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(onToggle).toHaveBeenCalledTimes(1)
})
