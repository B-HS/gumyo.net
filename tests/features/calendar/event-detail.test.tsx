import { expect, test } from 'bun:test'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { EventDetailPopover } from '@features/calendar/event-detail/event-detail-popover'
import { formatEventPeriod } from '@features/calendar/event-detail/event-period-text'
import { createOccurrence, RECURRING_EVENT, renderWithCalendar, SINGLE_EVENT } from '@tests/support/calendar/render-with-calendar'

const ANCHOR = { x: 120, y: 80 }

const renderDetail = ({ event = SINGLE_EVENT, shouldTakeFocus = true } = {}) => {
    const view = renderWithCalendar(
        <>
            <button type='button'>격자</button>
            <EventDetailPopover />
        </>,
    )
    const grid = screen.getByRole('button', { name: '격자' })
    grid.focus()
    act(() => view.update({ overlay: { kind: 'detail', event, anchor: ANCHOR, shouldTakeFocus } }))
    return { ...view, grid }
}

test('기간은 하루면 날짜 한 번, 종일이면 종일, 시각이 없으면 빈 글로 쓴다', () => {
    expect(formatEventPeriod(SINGLE_EVENT)).toEqual({ dates: '2026.12.25', time: '10:00 – 11:00' })
    expect(formatEventPeriod(createOccurrence({ endDate: '2027-01-02', isAllDay: true }))).toEqual({ dates: '2026.12.25 – 2027.01.02', time: '종일' })
    expect(formatEventPeriod(createOccurrence({ startTime: undefined, endTime: undefined })).time).toBe('')
})

test('상세가 일정의 내용과 반복 규칙을 보인다', () => {
    renderDetail({ event: { ...RECURRING_EVENT, location: '회의실', description: '안건', status: 'tentative' } })

    const text = screen.getByRole('dialog', { name: '주간 회의' }).textContent
    for (const part of ['2026.12.16', '10:00 – 11:00', '반복: 매주 수', '업무', '회의실', '안건', '미정']) expect(text).toContain(part)
})

test('키보드로 열면 첫 버튼이 초점을 받고 수정 창을 같은 자리에 연다', async () => {
    const { calendar } = renderDetail()
    const editButton = screen.getByRole('button', { name: '수정' })
    await waitFor(() => expect(document.activeElement).toBe(editButton))

    fireEvent.click(editButton)

    expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'edit', event: SINGLE_EVENT, anchor: ANCHOR })
})

test('두 번 눌러 열면 초점이 격자에 남는다', () => {
    const { grid } = renderDetail({ shouldTakeFocus: false })

    expect(screen.getByRole('dialog', { name: '회의' })).toBeTruthy()
    expect(document.activeElement).toBe(grid)
})

test('삭제는 상세를 닫고 격자에 초점을 준 뒤 확인 창을 연다', async () => {
    const { calendar, update } = renderDetail()

    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
    expect(calendar.openOverlay).not.toHaveBeenCalled()
    act(() => update({ overlay: null }))

    await waitFor(() => expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'delete', event: SINGLE_EVENT }))
    expect(calendar.focusGrid).toHaveBeenCalledTimes(1)
})

test('Escape 는 선택을 풀고 닫으며 초점을 연 자리로 돌려준다', async () => {
    const { calendar, update, grid } = renderDetail()

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(calendar.selectOccurrence).toHaveBeenCalledWith(null)
    expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
    act(() => update({ overlay: null }))

    await waitFor(() => expect(document.activeElement).toBe(grid))
    expect(calendar.openOverlay).not.toHaveBeenCalled()
})
