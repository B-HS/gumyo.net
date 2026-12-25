import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { FC } from 'react'
import { useForm, type FieldErrors, type Resolver } from 'react-hook-form'
import type { CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import {
    CalendarEventFields,
    type CalendarEventFieldLabels,
    type CalendarEventFieldsProps,
} from '@features/calendar-event-form/calendar-event-fields'
import { EVENT_COLOR_LABEL } from '@shared/constants/event-color'

const LABELS: CalendarEventFieldLabels = {
    title: '제목',
    description: '설명',
    location: '장소',
    allDay: '종일',
    startDate: '시작',
    endDate: '종료',
    startTime: '시작',
    endTime: '종료',
    hour: '{time} 시',
    minute: '{time} 분',
    group: '그룹',
    noGroup: '그룹 없음',
    color: '색상',
    colors: EVENT_COLOR_LABEL,
}
const GROUPS = [
    { id: 'work', name: '업무', color: 'bg-blue-500' },
    { id: 'old', name: '예전 그룹', color: '#3b82f6' },
]
const VALUES: CalendarEventFormValues = {
    title: '회의',
    isAllDay: false,
    startDate: '2026-12-25',
    endDate: '2026-12-25',
    startTime: '09:00',
    endTime: '10:00',
    groupId: 'work',
}
const DATE_ORDER = '종료일이 시작일보다 빠릅니다'
const TIME_ORDER = '종료 시각이 시작 시각보다 빠릅니다'
const TITLE_REQUIRED = '제목을 입력하세요'
const DESCRIPTION_LIMIT = 20
const DESCRIPTION_TOO_LONG = '설명이 너무 깁니다'

const resolveValues: Resolver<CalendarEventFormValues> = (values) => {
    const isDateWrong = values.endDate < values.startDate
    const isTimeWrong = !values.isAllDay && values.startDate === values.endDate && (values.endTime ?? '') <= (values.startTime ?? '')
    const errors: FieldErrors<CalendarEventFormValues> = {
        ...(values.title.trim() === '' && { title: { type: 'custom', message: TITLE_REQUIRED } }),
        ...((values.description ?? '').length > DESCRIPTION_LIMIT && { description: { type: 'custom', message: DESCRIPTION_TOO_LONG } }),
        ...(isDateWrong && { endDate: { type: 'custom', message: DATE_ORDER } }),
        ...(isTimeWrong && { endTime: { type: 'custom', message: TIME_ORDER } }),
    }
    return Object.keys(errors).length > 0 ? { values: {}, errors } : { values, errors: {} }
}

type SampleFormProps = Pick<CalendarEventFieldsProps, 'hasAllDayField'> & {
    values?: Partial<CalendarEventFormValues>
    onSave?: (values: CalendarEventFormValues) => void
}

const SampleForm: FC<SampleFormProps> = ({ values, onSave = () => {}, hasAllDayField }) => {
    const { control, handleSubmit } = useForm<CalendarEventFormValues>({ resolver: resolveValues, defaultValues: { ...VALUES, ...values } })

    return (
        <form noValidate aria-label='일정' onSubmit={handleSubmit((submittedValues) => onSave(submittedValues))}>
            <CalendarEventFields control={control} groups={GROUPS} labels={LABELS} hasAllDayField={hasAllDayField} />
        </form>
    )
}

const getSelect = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name })
const change = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
const submit = () => act(async () => fireEvent.submit(screen.getByRole('form', { name: '일정' })))
const pickOption = async (name: string) => {
    fireEvent.keyDown(screen.getByRole('combobox', { name: '그룹' }), { key: 'Enter' })
    await act(async () => fireEvent.keyDown(screen.getByRole('option', { name }), { key: 'Enter' }))
}

describe('CalendarEventFields 의 값', () => {
    test('달력에 글자로 친 날짜를 저장한다', async () => {
        const onSave = mock()
        render(<SampleForm onSave={onSave} />)

        fireEvent.click(screen.getByRole('button', { name: '종료, 2026.12.25' }))
        const input = within(screen.getByRole('dialog')).getByRole('textbox')
        await change(input, '2027.03.02')
        await act(async () => fireEvent.blur(input))
        await submit()

        expect(onSave.mock.calls).toEqual([[{ ...VALUES, endDate: '2027-03-02' }]])
    })

    test('설명과 장소가 없는 일정을 고쳐 저장한다', async () => {
        const onSave = mock()
        render(<SampleForm onSave={onSave} />)

        await change(screen.getByRole('textbox', { name: '장소' }), '3층')
        await change(getSelect('종료 분'), '30')
        await act(async () => fireEvent.click(screen.getByRole('radio', { name: '보라' })))
        await submit()

        expect(onSave.mock.calls).toEqual([[{ ...VALUES, location: '3층', endTime: '10:30', color: 'bg-purple-500' }]])
    })

    test('저장된 설명과 장소에서 시작한다', () => {
        render(<SampleForm values={{ description: '분기 계획', location: '3층' }} />)

        expect(['설명', '장소'].map((name) => screen.getByRole<HTMLInputElement>('textbox', { name }).value)).toEqual(['분기 계획', '3층'])
    })

    test('종일 칸을 빼도 종일 일정은 시각 없이 그대로 저장된다', async () => {
        const onSave = mock()
        render(<SampleForm values={{ isAllDay: true }} hasAllDayField={false} onSave={onSave} />)
        await submit()

        expect([screen.queryAllByRole('checkbox', { name: '종일' }).length, screen.queryAllByRole('combobox', { name: '시작 시' }).length]).toEqual([
            0, 0,
        ])
        expect(onSave.mock.calls).toEqual([[{ ...VALUES, isAllDay: true }]])
    })

    test('시각을 고르는 상자 넷의 이름이 서로 다르다', () => {
        render(<SampleForm />)

        expect(['시작 시', '시작 분', '종료 시', '종료 분'].map((name) => getSelect(name).value)).toEqual(['09', '00', '10', '00'])
    })

    test('종일을 켜면 시각이 사라지고 끄면 고른 시각이 돌아온다', async () => {
        render(<SampleForm />)
        await act(async () => fireEvent.click(screen.getByRole('checkbox', { name: '종일' })))
        expect(screen.queryByRole('combobox', { name: '시작 시' })).toBeNull()

        await act(async () => fireEvent.click(screen.getByRole('checkbox', { name: '종일' })))
        expect(getSelect('시작 시').value).toBe('09')
    })

    test('그룹 없음을 고르면 null 이 되고 null 은 그룹 없음으로 보인다', async () => {
        const onSave = mock()
        render(<SampleForm onSave={onSave} />)
        await pickOption('그룹 없음')
        await submit()

        expect(screen.getByRole('combobox', { name: '그룹' }).textContent).toBe('그룹 없음')
        expect(onSave.mock.calls).toEqual([[{ ...VALUES, groupId: null }]])
    })

    test('9색 밖의 색은 그룹에서 회색 견본으로 보이고 일정에서는 고르지 않은 상태로 남는다', async () => {
        const onSave = mock()
        render(<SampleForm values={{ groupId: 'old', color: '#123456' }} onSave={onSave} />)
        await submit()

        expect(document.querySelector('[data-slot=swatch-select] [data-slot=color-swatch]')?.className).toContain('bg-slate-400')
        expect(screen.getAllByRole('radio').some((radio) => radio.getAttribute('aria-checked') === 'true')).toBe(false)
        expect(onSave.mock.calls).toEqual([[{ ...VALUES, groupId: 'old', color: '#123456' }]])
    })
})

describe('CalendarEventFields 의 오류', () => {
    test('제목 오류를 입력에 잇고 그 입력으로 초점을 옮긴다', async () => {
        render(<SampleForm values={{ title: ' ' }} />)
        await submit()
        const input = screen.getByRole('textbox', { name: '제목' })

        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent).toBe(TITLE_REQUIRED)
        expect(screen.getByText('제목').getAttribute('data-invalid')).toBe('true')
        expect(document.activeElement === input).toBe(true)
    })

    test('설명 오류를 입력에 잇는다', async () => {
        render(<SampleForm values={{ description: '가'.repeat(DESCRIPTION_LIMIT + 1) }} />)
        const input = screen.getByRole('textbox', { name: '설명' })
        expect(input.hasAttribute('aria-invalid')).toBe(false)

        await submit()
        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent).toBe(DESCRIPTION_TOO_LONG)
    })

    test('시각 순서 오류는 종료 줄의 시각에만 붙고 그 시각으로 초점을 옮긴다', async () => {
        render(<SampleForm values={{ endTime: '08:00' }} />)
        await submit()

        expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([TIME_ORDER])
        expect(['시작 시', '종료 시', '종료 분'].map((name) => getSelect(name).getAttribute('aria-invalid'))).toEqual([null, 'true', 'true'])
        expect(document.getElementById(getSelect('종료 시').getAttribute('aria-describedby') ?? '')?.textContent).toBe(TIME_ORDER)
        expect(document.activeElement === getSelect('종료 시')).toBe(true)
    })

    test('다른 쪽 줄을 고치거나 종일을 켜면 순서 오류가 사라진다', async () => {
        render(<SampleForm values={{ endTime: '08:00' }} />)
        await submit()
        await change(getSelect('시작 시'), '07')
        expect(screen.queryAllByRole('alert')).toHaveLength(0)

        await change(getSelect('시작 시'), '09')
        expect(screen.queryAllByRole('alert')).toHaveLength(1)
        await act(async () => fireEvent.click(screen.getByRole('checkbox', { name: '종일' })))
        expect(screen.queryAllByRole('alert')).toHaveLength(0)
    })

    test('날짜 순서 오류는 종료 줄에 하나만 나오고 날짜 버튼으로 초점을 옮긴다', async () => {
        render(<SampleForm values={{ endDate: '2026-12-20' }} />)
        await submit()

        expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([DATE_ORDER])
        const dateButton = screen.getByRole('button', { name: '종료, 2026.12.20' })
        expect(document.activeElement === dateButton).toBe(true)
        expect(dateButton.getAttribute('aria-invalid')).toBe('true')
        expect(document.getElementById(dateButton.getAttribute('aria-describedby') ?? '')?.textContent).toBe(DATE_ORDER)
        expect(getSelect('종료 시').hasAttribute('aria-invalid')).toBe(false)
    })
})

describe('CalendarEventFields 의 Enter', () => {
    test('글자를 조합하는 중의 Enter 만 막는다', () => {
        render(<SampleForm />)
        const inputs = [screen.getByRole('textbox', { name: '제목' }), screen.getByRole('textbox', { name: '장소' })]

        expect(inputs.map((input) => fireEvent.keyDown(input, { key: 'Enter' }))).toEqual([true, true])
        expect(inputs.map((input) => fireEvent.keyDown(input, { key: 'Enter', isComposing: true }))).toEqual([false, false])
        expect(fireEvent.keyDown(screen.getByRole('textbox', { name: '설명' }), { key: 'Enter' })).toBe(true)
    })
})
