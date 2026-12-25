import { expect, mock, test } from 'bun:test'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import type { RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import type { ScopeRequest } from '@features/calendar/calendar-context/calendar-overlay.type'
import { RecurrenceScopeDialog } from '@features/calendar/recurrence-scope/recurrence-scope-dialog'
import { RECURRING_EVENT, renderWithCalendar } from '@tests/support/calendar/render-with-calendar'

const DELETE: ScopeRequest = { event: RECURRING_EVENT, action: { type: 'delete' } }
const UPDATE: ScopeRequest = { event: RECURRING_EVENT, action: { type: 'update', changes: { title: '새 제목' } } }

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const choose = (name: string) => act(async () => fireEvent.click(screen.getByRole('radio', { name })))
const readChecked = () => screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-checked'))

test('처음 값은 이 일정만이고 그대로 적용한다', async () => {
    const { calendar } = renderWithCalendar(<RecurrenceScopeDialog />, { scopeRequest: UPDATE })
    expect(screen.getByRole('alertdialog', { name: '반복 일정 수정' }).textContent).toContain('주간 회의, 2026.12.16')
    expect(readChecked()).toEqual(['true', 'false', 'false'])

    await press('적용')
    expect(calendar.answerScope).toHaveBeenNthCalledWith(1, 'one')
})

test.each([
    ['이 일정과 이후 일정', 'following'],
    ['모든 일정', 'all'],
] as const)('%p 을 고르면 %p 로 답한다', async (name, scope) => {
    const { calendar } = renderWithCalendar(<RecurrenceScopeDialog />, { scopeRequest: DELETE })
    expect(screen.getByRole('alertdialog', { name: '반복 일정 삭제' })).toBeDefined()
    await choose(name)
    await press('적용')

    expect(calendar.answerScope).toHaveBeenNthCalledWith(1, scope)
})

test('거절되면 고른 범위 그대로 열려 있고, 취소하면 범위 없이 답한다', async () => {
    const answerScope = mock<(scope: RecurrenceScope | null) => Promise<boolean>>(async () => false)
    renderWithCalendar(<RecurrenceScopeDialog />, { scopeRequest: UPDATE, answerScope })
    await choose('모든 일정')
    await press('적용')
    expect(answerScope.mock.calls).toEqual([['all']])
    expect(readChecked()).toEqual(['false', 'false', 'true'])

    await press('취소')
    expect(answerScope).toHaveBeenLastCalledWith(null)
})

test('다음 물음은 다시 이 일정만에서 시작하고, 닫히면 초점을 격자로 돌려준다', async () => {
    const { calendar, update } = renderWithCalendar(<RecurrenceScopeDialog />, { scopeRequest: UPDATE })
    await choose('모든 일정')
    update({ scopeRequest: null })
    await waitFor(() => expect(calendar.focusGrid).toHaveBeenCalledTimes(1))

    update({ scopeRequest: DELETE })
    expect(readChecked()).toEqual(['true', 'false', 'false'])
})
