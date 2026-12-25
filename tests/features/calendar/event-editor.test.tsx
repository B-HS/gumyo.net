import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { EventDeleteDialog } from '@features/calendar/event-delete-dialog/event-delete-dialog'
import { EventCreateDialog } from '@features/calendar/event-editor/event-create-dialog'
import { EventEditPopover } from '@features/calendar/event-editor/event-edit-popover'
import {
    createOccurrence,
    HIDDEN_GROUP,
    RECURRING_EVENT,
    renderWithCalendar,
    SINGLE_EVENT,
    TODAY,
    VISIBLE_GROUP,
} from '@tests/support/calendar/render-with-calendar'

const ANCHOR = { x: 100, y: 100 }
const CREATE = { overlay: { kind: 'create', date: TODAY } } as const
const EDIT = { overlay: { kind: 'edit', event: SINGLE_EVENT, anchor: ANCHOR } } as const
const NEW_EVENT = {
    title: '점검',
    description: '',
    location: '',
    isAllDay: true,
    startDate: TODAY,
    endDate: TODAY,
    startTime: '09:00',
    endTime: '10:00',
    groupId: VISIBLE_GROUP.id,
}

const change = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const getTitle = () => screen.getByRole<HTMLInputElement>('textbox', { name: '제목' })

describe('새 일정', () => {
    test('종일과 보이는 첫 그룹에서 시작하고, 글자로 친 날짜를 저장한 뒤 닫는다', async () => {
        const { calendar } = renderWithCalendar(<EventCreateDialog />, { ...CREATE, groups: [HIDDEN_GROUP, VISIBLE_GROUP] })
        await change(getTitle(), ' 점검 ')
        fireEvent.click(screen.getByRole('button', { name: '종료, 2026.12.25' }))
        const dateInput = within(screen.getAllByRole('dialog').at(-1) ?? document.body).getByRole('textbox')
        await change(dateInput, '2027.03.02')
        await act(async () => fireEvent.blur(dateInput))
        await press('저장')

        expect(calendar.createEvent).toHaveBeenCalledTimes(1)
        expect(calendar.createEvent).toHaveBeenCalledWith({ ...NEW_EVENT, endDate: '2027-03-02' })
        expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
    })

    test('모든 그룹을 숨겼으면 그룹 없음이 기본값이다', async () => {
        const { calendar } = renderWithCalendar(<EventCreateDialog />, { ...CREATE, groups: [HIDDEN_GROUP] })
        expect(screen.getByRole('combobox', { name: '그룹' }).textContent).toBe('그룹 없음')

        await change(getTitle(), '점검')
        await press('저장')
        expect(calendar.createEvent).toHaveBeenCalledWith({ ...NEW_EVENT, groupId: null })
    })

    test('제목이 비면 보내지 않고, 저장이 실패하면 값을 남긴 채 열려 있다', async () => {
        const createEvent = mock(async () => false)
        const { calendar } = renderWithCalendar(<EventCreateDialog />, { ...CREATE, createEvent })
        await press('저장')
        expect(screen.getByText('제목을 입력하세요.')).toBeDefined()
        expect(createEvent).not.toHaveBeenCalled()

        await change(getTitle(), '점검')
        await press('저장')
        expect(createEvent).toHaveBeenCalledTimes(1)
        expect(calendar.closeOverlay).not.toHaveBeenCalled()
        expect(getTitle().value).toBe('점검')
    })

    test('닫히면 초점을 격자로 돌려준다', async () => {
        const { calendar, update } = renderWithCalendar(<EventCreateDialog />, CREATE)
        update({ overlay: null })
        await waitFor(() => expect(calendar.focusGrid).toHaveBeenCalledTimes(1))
    })
})

describe('일정 수정', () => {
    test('시각만 바꾸면 기간만 보내고 저장이 끝난 뒤 닫는다', async () => {
        const request = Promise.withResolvers<boolean>()
        const changeEvent = mock(() => request.promise)
        const { calendar } = renderWithCalendar(<EventEditPopover />, { ...EDIT, changeEvent })
        await change(screen.getByRole('combobox', { name: '종료 분' }), '30')
        await press('저장')

        expect(changeEvent).toHaveBeenCalledWith(SINGLE_EVENT, {
            isAllDay: false,
            startDate: TODAY,
            endDate: TODAY,
            startTime: '10:00',
            endTime: '11:30',
        })
        await act(async () => fireEvent.submit(getTitle()))
        fireEvent.keyDown(getTitle(), { key: 'Escape' })
        expect(changeEvent).toHaveBeenCalledTimes(1)
        expect(calendar.closeOverlay).not.toHaveBeenCalled()

        await act(async () => request.resolve(true))
        expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
    })

    test('종일로 바꾸고 설명을 비우면 둘 다 보낸다', async () => {
        const event = createOccurrence({ description: '분기 계획' })
        const { calendar } = renderWithCalendar(<EventEditPopover />, { overlay: { kind: 'edit', event, anchor: ANCHOR } })
        await act(async () => fireEvent.click(screen.getByRole('checkbox', { name: '종일' })))
        await change(screen.getByRole('textbox', { name: '설명' }), '')
        await press('저장')

        expect(calendar.changeEvent).toHaveBeenCalledWith(event, { description: '', isAllDay: true, startDate: TODAY, endDate: TODAY })
    })

    test('저장이 실패하거나 범위를 고르지 않으면 적던 값이 남는다', async () => {
        const { calendar } = renderWithCalendar(<EventEditPopover />, { ...EDIT, changeEvent: mock(async () => false) })
        await change(getTitle(), '새 제목')
        await press('저장')

        expect(calendar.closeOverlay).not.toHaveBeenCalled()
        expect(getTitle().value).toBe('새 제목')
        expect(screen.getByRole('button', { name: '저장' }).hasAttribute('aria-busy')).toBe(false)
    })

    test('저장하는 동안 다른 일정의 창이 열렸으면 그 창을 닫지 않는다', async () => {
        const request = Promise.withResolvers<boolean>()
        const { calendar, update } = renderWithCalendar(<EventEditPopover />, { ...EDIT, changeEvent: mock(() => request.promise) })
        await change(getTitle(), '새 제목')
        await press('저장')
        update({ overlay: { kind: 'edit', event: RECURRING_EVENT, anchor: ANCHOR } })
        await act(async () => request.resolve(true))

        expect(calendar.closeOverlay).not.toHaveBeenCalled()
        expect(getTitle().value).toBe(RECURRING_EVENT.title)
    })
})

describe('일정 삭제', () => {
    test('제목과 날짜를 보이고 그 일정을 지운다', async () => {
        const { calendar } = renderWithCalendar(<EventDeleteDialog />, { overlay: { kind: 'delete', event: SINGLE_EVENT } })
        expect(screen.getByRole('alertdialog').textContent).toContain('"회의" 일정(2026.12.25)을 삭제합니다.')
        expect(calendar.removeEvent).not.toHaveBeenCalled()

        await press('삭제')
        expect(calendar.removeEvent).toHaveBeenCalledTimes(1)
        expect(calendar.removeEvent).toHaveBeenCalledWith(SINGLE_EVENT)
        expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
    })

    test('취소하면 지우지 않고, 실패하면 열려 있다', async () => {
        const removeEvent = mock(async () => false)
        const { calendar } = renderWithCalendar(<EventDeleteDialog />, { overlay: { kind: 'delete', event: SINGLE_EVENT }, removeEvent })
        await press('삭제')
        expect(calendar.closeOverlay).not.toHaveBeenCalled()

        await press('취소')
        expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
        expect(removeEvent).toHaveBeenCalledTimes(1)
    })

    test('반복 일정은 확인 창 대신 범위를 묻게 한다', () => {
        const { calendar } = renderWithCalendar(<EventDeleteDialog />, { overlay: { kind: 'delete', event: RECURRING_EVENT } })

        expect(screen.queryByRole('alertdialog')).toBeNull()
        expect(calendar.removeEvent).toHaveBeenCalledWith(RECURRING_EVENT)
        expect(calendar.closeOverlay).toHaveBeenCalledTimes(1)
    })
})
