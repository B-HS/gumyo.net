import { describe, expect, spyOn, test } from 'bun:test'
import { fireEvent, screen } from '@testing-library/react'
import { MonthGridView } from '@features/calendar/month-grid/month-grid-view'
import { createOccurrence, RECURRING_EVENT, renderWithCalendar, SINGLE_EVENT, TODAY } from '@tests/support/calendar/render-with-calendar'

const getGrid = () => screen.getByRole('grid', { name: '월간 달력' })
const getCell = (date: string) => screen.getByRole('gridcell', { name: date })
const getBar = (name: string) => screen.getByRole('button', { name })
const SINGLE_BAR = '회의, 2026-12-25'
const RECURRING_BAR = '주간 회의, 2026-12-16'

const CROWDED_EVENTS = Array.from({ length: 6 }, (_, index) => createOccurrence({ id: `crowded-${index}`, title: `일정 ${index}` }))

describe('칸과 막대', () => {
    test('오늘과 고른 날짜를 알리고 누르면 고르고 두 번 누르면 새 일정을 연다', () => {
        const { calendar } = renderWithCalendar(<MonthGridView />, { selectedDate: '2026-12-10' })
        expect(getCell(TODAY).getAttribute('aria-current')).toBe('date')
        expect(getCell('2026-12-10').getAttribute('aria-selected')).toBe('true')
        expect(screen.getAllByRole('gridcell')).toHaveLength(42)

        fireEvent.click(getCell('2026-12-11'))
        fireEvent.doubleClick(getCell('2026-12-11'))
        expect(calendar.selectDate).toHaveBeenCalledWith('2026-12-11')
        expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'create', date: '2026-12-11' })
    })

    test('새 달을 읽는 동안에도 다른 달의 날짜는 보이는 달을 기준으로 흐리다', () => {
        renderWithCalendar(<MonthGridView />, { month: '2027-01-01', gridMonth: '2026-12-01' })
        expect(getCell('2026-12-31').className).not.toContain('bg-background')
        expect(getCell('2027-01-01').className).toContain('bg-background')
    })

    test('일정에 정한 색이 그룹 색보다 먼저다', () => {
        renderWithCalendar(<MonthGridView />, {
            visibleEvents: [SINGLE_EVENT, createOccurrence({ id: 'red', title: '빨간 일정', color: 'bg-red-500' })],
        })
        expect(getBar('빨간 일정, 2026-12-25').querySelector('.bg-red-500')).toBeTruthy()
        expect(getBar('빨간 일정, 2026-12-25').querySelector('.bg-blue-500')).toBeNull()
        expect(getBar(SINGLE_BAR).querySelector('.bg-blue-500')).toBeTruthy()
    })

    test('매일 반복하는 일정도 key 가 겹치지 않는다', () => {
        const errorSpy = spyOn(console, 'error').mockImplementation(() => undefined)
        const visibleEvents = ['2026-12-14', '2026-12-15', '2026-12-16'].map((startDate) =>
            createOccurrence({ id: 'daily', title: '매일', startDate }),
        )
        renderWithCalendar(<MonthGridView />, { visibleEvents })
        const errors = errorSpy.mock.calls.length
        errorSpy.mockRestore()

        expect(screen.getAllByRole('button', { name: /^매일/ })).toHaveLength(3)
        expect(errors).toBe(0)
    })

    test('막대 안에 다른 버튼이 없고 끌기 설명이 한국어다', () => {
        renderWithCalendar(<MonthGridView />)
        expect(getBar(SINGLE_BAR).querySelector('button, [role=button], [tabindex], [data-slot=event-resize-handle]')).toBeNull()
        expect(getBar(SINGLE_BAR).getAttribute('aria-roledescription')).toBe('끌 수 있는 일정')
    })

    test('막대나 손잡이를 누르면 고르고 두 번 누르면 초점을 두고 상세를 연다', () => {
        const { calendar } = renderWithCalendar(<MonthGridView />)
        const handle = getBar(SINGLE_BAR).parentElement?.querySelector('[data-edge=end]') ?? document.body
        fireEvent.mouseDown(handle, { button: 0 })
        expect(calendar.selectOccurrence).toHaveBeenCalledWith(SINGLE_EVENT)

        fireEvent.doubleClick(handle, { clientX: 30, clientY: 40 })
        expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'detail', event: SINGLE_EVENT, anchor: { x: 30, y: 40 }, shouldTakeFocus: false })
    })

    test('더보기는 날짜 서랍을 열고 그 버튼의 Enter 와 Delete 는 격자가 가로채지 않는다', () => {
        const { calendar } = renderWithCalendar(<MonthGridView />, {
            visibleEvents: CROWDED_EVENTS,
            selectedDate: TODAY,
            selectedOccurrenceId: CROWDED_EVENTS[0].occurrenceId,
        })
        const more = getBar('+3개 더보기')
        expect(fireEvent.keyDown(more, { key: 'Enter' })).toBe(true)
        fireEvent.keyDown(more, { key: 'Delete' })
        expect(calendar.openOverlay).not.toHaveBeenCalled()

        fireEvent.click(more)
        expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'day', date: TODAY })
    })
})

describe('격자의 키보드', () => {
    test.each([
        ['2026-12-31', 'ArrowDown', '2027-01-07'],
        ['2026-12-01', 'ArrowLeft', '2026-11-30'],
        ['2026-12-10', 'ArrowUp', '2026-12-03'],
        ['2026-12-10', 'ArrowRight', '2026-12-11'],
        [null, 'ArrowRight', TODAY],
    ])('%s 에서 %s 는 %s 로 옮기고 그 달을 보인다', (selectedDate, key, date) => {
        const { calendar } = renderWithCalendar(<MonthGridView />, { selectedDate })
        fireEvent.keyDown(getGrid(), { key })
        expect(calendar.showDate).toHaveBeenCalledWith(date)
    })

    test.each([
        ['고른 날짜', { selectedDate: '2026-12-10' }, '2026-12-10'],
        ['이번 달이면 오늘', {}, TODAY],
        ['일정을 골라 둔 뒤에도 고른 날짜', { selectedDate: '2026-12-10', selectedOccurrenceId: SINGLE_EVENT.occurrenceId }, '2026-12-10'],
        ['다른 달이면 1일', { month: '2027-02-01' }, '2027-02-01'],
    ])('Enter 는 %s로 새 일정을 연다', (_, changes, date) => {
        const { calendar } = renderWithCalendar(<MonthGridView />, changes)
        fireEvent.keyDown(getGrid(), { key: 'Enter' })
        expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'create', date })
    })

    test('고른 일정이 있을 때만 Delete 가 확인 창을 열고 Escape 는 선택을 푼다', () => {
        const { calendar, update } = renderWithCalendar(<MonthGridView />)
        fireEvent.keyDown(getGrid(), { key: 'Delete' })
        expect(calendar.openOverlay).not.toHaveBeenCalled()

        update({ selectedOccurrenceId: SINGLE_EVENT.occurrenceId })
        fireEvent.keyDown(getGrid(), { key: 'Delete' })
        expect(calendar.focusGrid).toHaveBeenCalled()
        expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'delete', event: SINGLE_EVENT })

        fireEvent.keyDown(getGrid(), { key: 'Escape' })
        expect(calendar.selectOccurrence).toHaveBeenLastCalledWith(null)
        expect(calendar.closeOverlay).toHaveBeenCalled()
    })

    test('브라우저의 단축키는 막지 않는다', () => {
        const { calendar } = renderWithCalendar(<MonthGridView />, { selectedDate: TODAY })
        expect(fireEvent.keyDown(getGrid(), { key: 'ArrowLeft', altKey: true })).toBe(true)
        expect(calendar.showDate).not.toHaveBeenCalled()
    })
})

describe('막대의 키보드', () => {
    test('초점을 받은 막대를 고르고, 다른 일정이 골라져 있어도 그 막대의 일정을 지운다', () => {
        const { calendar } = renderWithCalendar(<MonthGridView />, { selectedOccurrenceId: SINGLE_EVENT.occurrenceId })
        fireEvent.focus(getBar(RECURRING_BAR))
        expect(calendar.selectOccurrence).toHaveBeenCalledWith(RECURRING_EVENT)

        fireEvent.keyDown(getBar(RECURRING_BAR), { key: 'Backspace' })
        expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'delete', event: RECURRING_EVENT })
    })

    test.each(['Enter', ' '])('"%s" 는 초점을 가져가는 상세를 연다', (key) => {
        const { calendar } = renderWithCalendar(<MonthGridView />, { selectedDate: TODAY })
        expect(fireEvent.keyDown(getBar(SINGLE_BAR), { key })).toBe(false)
        expect(calendar.openOverlay).toHaveBeenCalledTimes(1)
        expect(calendar.openOverlay).toHaveBeenCalledWith(expect.objectContaining({ kind: 'detail', event: SINGLE_EVENT, shouldTakeFocus: true }))
    })

    test('F2 는 수정을 연다', () => {
        const { calendar } = renderWithCalendar(<MonthGridView />)
        fireEvent.keyDown(getBar(SINGLE_BAR), { key: 'F2' })
        expect(calendar.openOverlay).toHaveBeenCalledWith(expect.objectContaining({ kind: 'edit', event: SINGLE_EVENT }))
    })
})
