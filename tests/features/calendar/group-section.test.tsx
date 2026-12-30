import { expect, mock, test } from 'bun:test'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { GroupSection } from '@features/calendar/sidebar/group-section'
import { ApiError } from '@shared/api/api-error'
import { HIDDEN_GROUP, renderWithCalendar, VISIBLE_GROUP } from '@tests/support/calendar/render-with-calendar'

const EMPTY_GROUP = { ...VISIBLE_GROUP, id: 'empty', name: '빈 그룹', eventCount: 0 }
const HIDDEN_OPTION = `'${HIDDEN_GROUP.name}' 그룹으로 옮기기`

const getRow = (name: string) => screen.getByRole('checkbox', { name })
const getAddButton = () => screen.getByRole('button', { name: '새 그룹' })
const pressOnRow = (name: string, key: string) => {
    act(() => getRow(name).focus())
    fireEvent.keyDown(getRow(name), { key })
}
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const expectFocus = (getElement: () => HTMLElement) => waitFor(() => expect(document.activeElement === getElement()).toBe(true))

test('누르기와 Enter 가 그룹을 한 번씩 켜고 끈다', () => {
    const { calendar } = renderWithCalendar(<GroupSection />)
    expect(getRow(HIDDEN_GROUP.name).getAttribute('aria-checked')).toBe('false')

    fireEvent.click(getRow(HIDDEN_GROUP.name))
    pressOnRow(VISIBLE_GROUP.name, 'Enter')

    expect(calendar.changeGroup).toHaveBeenNthCalledWith(1, HIDDEN_GROUP.id, { isVisible: true })
    expect(calendar.changeGroup).toHaveBeenLastCalledWith(VISIBLE_GROUP.id, { isVisible: false })
    expect(calendar.changeGroup).toHaveBeenCalledTimes(2)
})

test('F2 로 고쳐 저장하면 그 그룹의 줄로 초점이 돌아간다', async () => {
    const { calendar } = renderWithCalendar(<GroupSection />)
    pressOnRow(VISIBLE_GROUP.name, 'F2')
    const input = screen.getByRole('textbox', { name: '그룹 이름' })
    expect(screen.getByRole('dialog', { name: '그룹 수정' })).toBeTruthy()

    fireEvent.change(input, { target: { value: ' 회사 ' } })
    await press('저장')

    expect(calendar.changeGroup).toHaveBeenCalledWith(VISIBLE_GROUP.id, { name: '회사', color: VISIBLE_GROUP.color })
    await expectFocus(() => getRow(VISIBLE_GROUP.name))
})

test('수정을 취소하면 저장하지 않고 그 그룹의 줄로 돌아간다', async () => {
    const { calendar } = renderWithCalendar(<GroupSection />)
    pressOnRow(HIDDEN_GROUP.name, 'F2')

    await press('취소')

    await expectFocus(() => getRow(HIDDEN_GROUP.name))
    expect(calendar.changeGroup).not.toHaveBeenCalled()
})

test('새 그룹은 이름이 비면 오류를 보이고 저장하면 추가 버튼으로 돌아간다', async () => {
    const { calendar } = renderWithCalendar(<GroupSection />, { groups: [] })
    await act(async () => fireEvent.click(getAddButton()))

    await press('저장')
    expect(screen.getByText('그룹 이름을 입력하세요.')).toBeTruthy()
    expect(calendar.createGroup).not.toHaveBeenCalled()

    fireEvent.change(screen.getByRole('textbox', { name: '그룹 이름' }), { target: { value: '여행' } })
    await press('저장')

    expect(calendar.createGroup).toHaveBeenCalledWith({ name: '여행', color: 'bg-blue-500' })
    await expectFocus(getAddButton)
})

test('저장이 거절되면 창과 적던 이름이 남는다', async () => {
    renderWithCalendar(<GroupSection />, { changeGroup: mock(async () => false) })
    pressOnRow(VISIBLE_GROUP.name, 'F2')
    fireEvent.change(screen.getByRole('textbox', { name: '그룹 이름' }), { target: { value: '회사' } })

    await press('저장')

    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '그룹 이름' }).value).toBe('회사')
})

test('일정이 없는 그룹은 묻기만 하고 지운 뒤 추가 버튼으로 간다', async () => {
    const { calendar } = renderWithCalendar(<GroupSection />, { groups: [VISIBLE_GROUP, EMPTY_GROUP] })
    pressOnRow(EMPTY_GROUP.name, 'Delete')
    expect(within(screen.getByRole('alertdialog')).queryByRole('combobox')).toBeNull()

    await press('삭제')

    expect(calendar.removeGroup).toHaveBeenCalledWith({ id: EMPTY_GROUP.id, moveTo: undefined })
    await expectFocus(getAddButton)
})

test('이미 지워진 그룹이면 지운 것으로 보고 창을 닫는다', async () => {
    const removeGroup = mock(async () => {
        throw new ApiError('NOT_FOUND')
    })
    renderWithCalendar(<GroupSection />, { groups: [EMPTY_GROUP], removeGroup })
    pressOnRow(EMPTY_GROUP.name, 'Delete')
    await press('삭제')

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})

test('일정이 있는 그룹은 고른 그룹으로 옮기고 지운다', async () => {
    const { calendar } = renderWithCalendar(<GroupSection />)
    pressOnRow(VISIBLE_GROUP.name, 'Backspace')
    const target = screen.getByRole('combobox', { name: '일정을 둘 곳' })
    expect(target.textContent).toBe('그룹 없음으로 두기')

    fireEvent.keyDown(target, { key: 'Enter' })
    expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual(['그룹 없음으로 두기', HIDDEN_OPTION])
    fireEvent.keyDown(screen.getByRole('option', { name: HIDDEN_OPTION }), { key: 'Enter' })
    await press('삭제')

    expect(calendar.removeGroup).toHaveBeenCalledWith({ id: VISIBLE_GROUP.id, moveTo: HIDDEN_GROUP.id })
})

test('그 사이 일정이 생겨 거절되면 창이 남아 옮길 곳을 묻는다', async () => {
    const removeGroup = mock(async ({ moveTo }: { id: string; moveTo?: string }) => {
        if (moveTo === undefined) throw new ApiError('CALENDAR_GROUP_HAS_EVENTS')
    })
    renderWithCalendar(<GroupSection />, { groups: [EMPTY_GROUP], removeGroup })
    pressOnRow(EMPTY_GROUP.name, 'Delete')
    await press('삭제')
    expect(await screen.findByText(/이 그룹의 일정은 지워지지 않습니다/)).toBeTruthy()

    await press('삭제')

    expect(removeGroup).toHaveBeenLastCalledWith({ id: EMPTY_GROUP.id, moveTo: 'none' })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})
