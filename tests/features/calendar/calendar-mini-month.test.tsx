import { expect, test } from 'bun:test'
import { fireEvent, screen } from '@testing-library/react'
import { CalendarMiniMonth } from '@features/calendar/sidebar/calendar-mini-month'
import { renderWithCalendar } from '@tests/support/calendar/render-with-calendar'

const readDays = (container: HTMLElement) => [...container.querySelectorAll('.grid > span')].slice(7).map(({ textContent }) => textContent)

test('이전 달과 다음 달 말고는 누를 것이 없다', () => {
    const { calendar } = renderWithCalendar(<CalendarMiniMonth />)
    const buttons = screen.getAllByRole('button')
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['이전 달', '다음 달'])

    buttons.forEach((button) => fireEvent.click(button))

    expect(calendar.showMonth).toHaveBeenNthCalledWith(1, -1)
    expect(calendar.showMonth).toHaveBeenNthCalledWith(2, 1)
})

test('늘 여섯 줄이고 다른 달의 칸은 비며 오늘은 그 달에서만 채운다', () => {
    const { container, update } = renderWithCalendar(<CalendarMiniMonth />)
    const days = readDays(container)
    expect(days).toHaveLength(42)
    expect(days.slice(0, 3)).toEqual(['', '', '1'])
    expect(days.filter(Boolean)).toHaveLength(31)
    expect(container.querySelector('.bg-primary')?.textContent).toBe('25')

    update({ month: '2027-01-01' })

    expect(screen.getByText('2027.01')).toBeTruthy()
    expect(readDays(container)).toHaveLength(42)
    expect(container.querySelector('.bg-primary')).toBeNull()
})
