import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { DayList } = await import('@features/trip/day-list/day-list')

const { dayList } = ko.tripEditor
const DAYS = [
    { id: 'day-1', shortLabel: '10.01', title: '도착' },
    { id: 'day-2', shortLabel: '10.02', title: '교토' },
]
const onSelect = mock()
const onCreate = mock()
const onDelete = mock<(dayId: string) => Promise<void>>()

const createList = (days = DAYS) => (
    <TooltipProvider>
        <DayList days={days} selectedDayId='day-1' onSelect={onSelect} onCreate={onCreate} onDelete={onDelete} onReorder={mock()} />
    </TooltipProvider>
)

const askSecondDelete = () => {
    const button = screen.getAllByRole('button', { name: dayList.remove })[1]!
    button.focus()
    fireEvent.click(button)
    return button
}

const answer = (name: string) =>
    act(async () => {
        fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))
        await Bun.sleep(0)
    })

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    onSelect.mockReset()
    onCreate.mockReset()
    onDelete.mockReset().mockResolvedValue()
})

test('고른 날짜를 표시하고, 다른 날짜와 추가를 누르면 알린다', () => {
    render(createList())
    expect(screen.getByRole('button', { current: true }).textContent).toBe('10.01도착')

    fireEvent.click(screen.getByRole('button', { name: /교토/ }))
    fireEvent.click(screen.getByRole('button', { name: dayList.add }))
    expect(onSelect).toHaveBeenCalledWith('day-2')
    expect(onCreate).toHaveBeenCalledTimes(1)
})

test('취소하면 지우지 않고 누른 버튼으로 초점이 돌아간다', async () => {
    render(createList())
    const button = askSecondDelete()
    expect(screen.queryByText('10.02 교토의 일정과 경로가 함께 삭제됩니다.')).not.toBeNull()

    await answer(common.cancel)
    expect(onDelete).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(button)
})

test('지우면 창이 닫히고, 행이 사라졌으므로 초점이 목록으로 간다', async () => {
    const { rerender } = render(createList())
    onDelete.mockImplementation(async () => rerender(createList(DAYS.slice(0, 1))))
    askSecondDelete()
    await answer(dayList.delete)

    expect(onDelete).toHaveBeenCalledWith('day-2')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    await waitFor(() => expect(document.activeElement?.getAttribute('data-slot')).toBe('day-list'))
})

test('날짜가 없으면 안내가 나온다', () => {
    render(createList([]))
    expect(screen.queryByText(dayList.empty)).not.toBeNull()
})
