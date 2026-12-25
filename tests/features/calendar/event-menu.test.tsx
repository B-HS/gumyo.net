import { expect, test } from 'bun:test'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { EventMenu } from '@features/calendar/event-menu/event-menu'
import { HIDDEN_GROUP, RECURRING_EVENT, renderWithCalendar, SINGLE_EVENT } from '@tests/support/calendar/render-with-calendar'

const openMenu = (event = SINGLE_EVENT, point = { clientX: 40, clientY: 50 }) => {
    const view = renderWithCalendar(
        <EventMenu event={event}>
            <div data-testid='bar'>막대</div>
        </EventMenu>,
    )
    fireEvent.contextMenu(screen.getByTestId('bar'), point)
    return view
}

test('지금 그룹에 표시가 있고 다른 그룹이나 그룹 없음으로 옮긴다', () => {
    const { calendar, unmount } = openMenu(RECURRING_EVENT)
    const items = screen.getAllByRole('menuitemradio')
    expect(items.map((item) => [item.textContent, item.getAttribute('aria-checked')])).toEqual([
        ['그룹 없음', 'false'],
        ['업무', 'true'],
        ['집안일', 'false'],
    ])
    fireEvent.click(items[2])
    expect(calendar.changeEvent).toHaveBeenCalledWith(RECURRING_EVENT, { groupId: HIDDEN_GROUP.id })
    unmount()

    const { calendar: nextCalendar } = openMenu()
    fireEvent.click(screen.getByRole('menuitemradio', { name: '그룹 없음' }))
    expect(nextCalendar.changeEvent).toHaveBeenCalledWith(SINGLE_EVENT, { groupId: null })
})

test('지금 그룹을 다시 고르면 저장하지 않는다', () => {
    const { calendar } = openMenu()
    fireEvent.click(screen.getByRole('menuitemradio', { name: '업무' }))
    expect(calendar.changeEvent).not.toHaveBeenCalled()
})

test('수정은 메뉴를 연 자리에 바로 열고 초점을 옮기지 않는다', async () => {
    const { calendar } = openMenu()
    fireEvent.click(screen.getByRole('menuitem', { name: '일정 수정' }))

    expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'edit', event: SINGLE_EVENT, anchor: { x: 40, y: 50 } })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    await Bun.sleep(10)
    expect(calendar.focusGrid).not.toHaveBeenCalled()
})

test('좌표 없이 연 메뉴의 수정은 막대의 왼쪽 아래에 연다', () => {
    const { calendar } = renderWithCalendar(
        <EventMenu event={SINGLE_EVENT}>
            <div data-testid='bar'>막대</div>
        </EventMenu>,
    )
    const bar = screen.getByTestId('bar')
    bar.getBoundingClientRect = () => DOMRect.fromRect({ x: 12, y: 30, width: 100, height: 20 })
    fireEvent.contextMenu(bar, { clientX: 0, clientY: 0 })
    fireEvent.click(screen.getByRole('menuitem', { name: '일정 수정' }))

    expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'edit', event: SINGLE_EVENT, anchor: { x: 12, y: 50 } })
})

test('삭제는 메뉴가 닫히고 격자에 초점을 준 뒤 확인 창을 연다', async () => {
    const { calendar } = openMenu()
    fireEvent.click(screen.getByRole('menuitem', { name: '일정 삭제' }))

    await waitFor(() => expect(calendar.openOverlay).toHaveBeenCalledWith({ kind: 'delete', event: SINGLE_EVENT }))
    expect(calendar.focusGrid).toHaveBeenCalledTimes(1)
    expect(calendar.removeEvent).not.toHaveBeenCalled()
})
