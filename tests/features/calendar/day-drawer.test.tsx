import { expect, test } from 'bun:test'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { DayDrawer } from '@features/calendar/day-drawer/day-drawer'
import { createOccurrence, renderWithCalendar, SINGLE_EVENT, TODAY } from '@tests/support/calendar/render-with-calendar'

const EARLY_EVENT = createOccurrence({ id: 'early', title: '아침 운동', startTime: '07:00', endTime: '08:00', color: 'bg-pink-500' })
const LONG_EVENT = createOccurrence({ id: 'trip', title: '여행', startDate: '2026-12-24', endDate: '2026-12-26', isAllDay: true, groupId: null })
const OTHER_DAY_EVENT = createOccurrence({ id: 'other', title: '다른 날', startDate: '2026-12-26' })
const EVENTS = [SINGLE_EVENT, OTHER_DAY_EVENT, EARLY_EVENT, LONG_EVENT]
const DAY_OVERLAY = { kind: 'day', date: TODAY } as const

const readTitles = () => screen.queryAllByRole('listitem').map((row) => row.querySelector('button')?.textContent)

test('그날의 일정만 격자와 같은 순서와 일정 색으로 보인다', () => {
    renderWithCalendar(<DayDrawer />, { overlay: DAY_OVERLAY, visibleEvents: EVENTS })

    expect(screen.getByRole('dialog', { name: '2026.12.25' })).toBeTruthy()
    expect(readTitles()).toEqual(['여행', '아침 운동', '회의'])
    expect(screen.getAllByRole('listitem')[1].querySelector('[data-slot=color-swatch]')?.className).toContain('bg-pink-500')
})

test('서랍을 연 채 일정이 숨겨지면 줄이 사라지고, 남은 것이 없으면 안내가 나온다', () => {
    const { update } = renderWithCalendar(<DayDrawer />, { overlay: DAY_OVERLAY, visibleEvents: EVENTS })

    act(() => update({ visibleEvents: [LONG_EVENT] }))
    expect(readTitles()).toEqual(['여행'])

    act(() => update({ visibleEvents: [] }))
    expect(screen.getByText('일정이 없습니다.')).toBeTruthy()
})

test('줄을 누르면 서랍을 닫고 격자에 초점을 준 뒤 그 일정의 상세를 연다', async () => {
    const gridRef = { current: document.createElement('div') }
    const { calendar, update } = renderWithCalendar(<DayDrawer />, { overlay: DAY_OVERLAY, visibleEvents: EVENTS, gridRef })

    fireEvent.click(screen.getByRole('button', { name: '아침 운동' }))
    expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
    expect(calendar.openOverlay).not.toHaveBeenCalled()
    act(() => update({ overlay: null }))

    await waitFor(() =>
        expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'detail', event: EARLY_EVENT, anchor: { x: 0, y: 0 }, shouldTakeFocus: true }),
    )
    expect(calendar.focusGrid).toHaveBeenCalledTimes(1)
    expect(calendar.selectOccurrence).toHaveBeenCalledWith(EARLY_EVENT)
})

test('그냥 닫으면 초점이 연 자리로 돌아간다', async () => {
    const { calendar, update } = renderWithCalendar(
        <>
            <button type='button'>더보기</button>
            <DayDrawer />
        </>,
        { visibleEvents: EVENTS },
    )
    const opener = screen.getByRole('button', { name: '더보기' })
    opener.focus()
    act(() => update({ overlay: DAY_OVERLAY }))
    act(() => update({ overlay: null }))

    await waitFor(() => expect(document.activeElement).toBe(opener))
    expect(calendar.openOverlay).not.toHaveBeenCalled()
})
