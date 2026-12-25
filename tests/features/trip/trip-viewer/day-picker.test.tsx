import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import koMessages from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(koMessages)

const { DayPicker } = await import('@features/trip/trip-viewer/day-picker')

const DAYS = ['2026-10-02', '2026-10-03', '2026-10-04'].map((date, index) => ({
    id: `day-${index}`,
    date,
    shortLabel: `${index + 1}일차`,
    completedCount: index,
    totalCount: 4,
}))

const renderPicker = (activeDayIndex = 1) => {
    const onSelect = mock<(dayIndex: number) => void>(() => {})
    render(
        <TooltipProvider>
            <DayPicker days={DAYS} activeDayIndex={activeDayIndex} panelId='panel' onSelect={onSelect} />
        </TooltipProvider>,
    )
    return onSelect
}

const openCalendar = () => {
    fireEvent.click(screen.getByRole('button', { name: '달력에서 날짜 선택' }))
    return within(screen.getByRole('grid'))
}

describe('DayPicker', () => {
    test('고른 날과 완료 수를 보이고 누른 날을 알린다', () => {
        const onSelect = renderPicker()

        expect(screen.getByRole('button', { name: /10\.03 2일차 1 \/ 4/ }).getAttribute('aria-pressed')).toBe('true')
        fireEvent.click(screen.getByRole('button', { name: /3일차/ }))
        expect(onSelect.mock.calls).toEqual([[2]])
    })

    test('화살표 키로 옮기고 끝에서 멈춘다', () => {
        const onSelect = renderPicker(2)
        const button = screen.getByRole('button', { name: /3일차/ })

        fireEvent.keyDown(button, { key: 'ArrowRight' })
        expect(onSelect).not.toHaveBeenCalled()
        fireEvent.keyDown(button, { key: 'ArrowLeft' })
        expect(onSelect.mock.calls).toEqual([[1]])
    })

    test('달력 안의 화살표 키는 날짜를 바꾸지 않는다', () => {
        const onSelect = renderPicker()
        const calendar = openCalendar()

        fireEvent.keyDown(calendar.getByRole('gridcell', { selected: true }), { key: 'ArrowRight' })
        expect(onSelect).not.toHaveBeenCalled()
    })

    test('달력에서 여행 밖의 날짜는 막고 여행 날짜는 고른 뒤 닫는다', () => {
        const onSelect = renderPicker()
        const calendar = openCalendar()
        const outside = calendar.getByText('5')

        expect(outside.closest('[role=gridcell]')?.getAttribute('aria-disabled')).toBe('true')
        fireEvent.click(outside)
        expect(onSelect).not.toHaveBeenCalled()

        fireEvent.click(calendar.getByText('4'))
        expect(onSelect.mock.calls).toEqual([[2]])
        expect(screen.queryByRole('grid')).toBeNull()
    })
})
