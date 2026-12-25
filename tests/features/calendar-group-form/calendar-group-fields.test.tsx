import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { useForm, type FieldErrors, type Resolver } from 'react-hook-form'
import type { CalendarGroupFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarGroupFields } from '@features/calendar-group-form/calendar-group-fields'
import { EVENT_COLOR_LABEL } from '@shared/constants/event-color'

const NAME_REQUIRED = '그룹 이름을 입력하세요'
const LABELS = { name: '그룹 이름', color: '색상', colors: EVENT_COLOR_LABEL }

const resolveValues: Resolver<CalendarGroupFormValues> = (values) => {
    const errors: FieldErrors<CalendarGroupFormValues> = values.name === '' ? { name: { type: 'custom', message: NAME_REQUIRED } } : {}
    return errors.name ? { values: {}, errors } : { values, errors: {} }
}

const SampleForm: FC<{ values: CalendarGroupFormValues; onSave: (values: CalendarGroupFormValues) => void }> = ({ values, onSave }) => {
    const { control, handleSubmit } = useForm<CalendarGroupFormValues>({ resolver: resolveValues, defaultValues: values })

    return (
        <form noValidate aria-label='그룹' onSubmit={handleSubmit((submitted) => onSave(submitted))}>
            <CalendarGroupFields control={control} labels={LABELS} />
        </form>
    )
}

const submit = () => act(async () => fireEvent.submit(screen.getByRole('form', { name: '그룹' })))
const typeName = (value: string) => act(async () => fireEvent.change(screen.getByRole('textbox', { name: LABELS.name }), { target: { value } }))

test('이름만 고치면 9색 밖의 저장된 색이 남고 고르면 그 색이 된다', async () => {
    const onSave = mock()
    render(<SampleForm values={{ name: '집', color: '#3b82f6' }} onSave={onSave} />)

    await typeName('집안일')
    await submit()
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: '초록' })))
    await submit()

    expect(onSave.mock.calls).toEqual([[{ name: '집안일', color: '#3b82f6' }], [{ name: '집안일', color: 'bg-green-500' }]])
})

test('이름이 비면 저장하지 않고 오류를 이름에 잇는다', async () => {
    const onSave = mock()
    render(<SampleForm values={{ name: '', color: 'bg-blue-500' }} onSave={onSave} />)
    await submit()
    const input = screen.getByRole('textbox', { name: LABELS.name })

    expect(onSave).not.toHaveBeenCalled()
    expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent).toBe(NAME_REQUIRED)
    expect(document.activeElement === input).toBe(true)
})
