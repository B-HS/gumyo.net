import { beforeEach, expect, mock, test } from 'bun:test'
import { zodResolver } from '@hookform/resolvers/zod'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import { SAVE_BAR_TEXT } from '@shared/constants/save-bar-text'
import { ApiError } from '@shared/api/api-error'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { FormScope } = await import('@features/trip/form/form-scope')
const { TripDateField } = await import('@features/trip/form/trip-date-field')
const { TripForm } = await import('@features/trip/form/trip-form')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')

const schema = z.object({ name: z.string().min(1, 'validation.required'), date: z.string() })
type Values = z.infer<typeof schema>

const DEFAULT_VALUES = { name: '난바', date: '2026-12-25' }
const saveBar = SAVE_BAR_TEXT.ko

const saveFlights = mock(async (values: Values) => values)
const saveLodgings = mock(async (values: Values) => values)
const handleLeave = mock()

type TestFormProps = { label: string; isBlocked?: boolean; onSubmit: (values: Values) => Promise<Values> }

const TestForm: FC<TestFormProps> = ({ label, isBlocked, onSubmit }) => {
    'use no memo'
    const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: DEFAULT_VALUES })

    return (
        <TripForm form={form} label={label} isBlocked={isBlocked} onSubmit={onSubmit}>
            <input aria-label={`${label} 이름`} {...form.register('name')} />
            <TripDateField control={form.control} name='date' label={`${label} 날짜`} />
        </TripForm>
    )
}

const TestScreen: FC<{ isBlocked?: boolean }> = ({ isBlocked }) => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <button type='button' onClick={() => scope.requestLeave(handleLeave)}>
                다른 탭
            </button>
            <FormScope scope={scope}>
                <TestForm label='항공편' isBlocked={isBlocked} onSubmit={saveFlights} />
                <TestForm label='숙소' onSubmit={saveLodgings} />
            </FormScope>
        </TooltipProvider>
    )
}

const getName = (label: string) => screen.getByRole<HTMLInputElement>('textbox', { name: `${label} 이름` })

const typeName = (label: string, value: string) => fireEvent.change(getName(label), { target: { value } })

const pressSave = (target: Element = document.body, modifier: 'ctrlKey' | 'metaKey' = 'ctrlKey') =>
    act(async () => {
        fireEvent.keyDown(target, { key: 's', [modifier]: true })
        await Bun.sleep(0)
    })

const typeDate = (label: string, text: string) => {
    fireEvent.click(screen.getByRole('button', { name: `${label} 날짜, 2026.12.25` }))
    const input = screen.getByPlaceholderText('YYYY.MM.DD')
    act(() => input.focus())
    fireEvent.change(input, { target: { value: text } })
    return input
}

const hasStatus = (text: string) => screen.getAllByRole('status').some(({ textContent }) => textContent?.includes(text))

beforeEach(() => {
    for (const fn of [saveFlights, saveLodgings]) fn.mockReset().mockImplementation(async (values) => values)
    handleLeave.mockReset()
})

test('바뀐 것이 없으면 단축키도 요청하지 않는다', async () => {
    render(<TestScreen />)
    await pressSave(getName('항공편'))

    expect([saveFlights.mock.calls.length, saveLodgings.mock.calls.length]).toEqual([0, 0])
})

test('초점이 옆 폼에 있어도 바뀐 폼만 저장하고, 이어서 바꾼 값도 저장한다', async () => {
    render(<TestScreen />)
    typeName('숙소', '우메다')
    await pressSave(getName('항공편'), 'metaKey')

    expect(saveFlights).not.toHaveBeenCalled()
    expect(saveLodgings.mock.calls).toEqual([[{ ...DEFAULT_VALUES, name: '우메다' }]])
    expect(hasStatus(saveBar.saved)).toBe(true)

    typeName('숙소', '교토')
    await pressSave()
    expect(saveLodgings.mock.calls.at(1)).toEqual([{ ...DEFAULT_VALUES, name: '교토' }])
})

test('한쪽이 실패해도 다른 쪽을 저장하고, 실패한 이름과 입력을 남긴다', async () => {
    saveFlights.mockRejectedValue(new ApiError('INTERNAL_ERROR'))
    render(<TestScreen />)
    typeName('항공편', 'KE723')
    typeName('숙소', '우메다')
    await pressSave()

    expect(saveLodgings).toHaveBeenCalledTimes(1)
    expect(hasStatus('항공편 저장 실패')).toBe(true)
    expect(getName('항공편').value).toBe('KE723')
})

test('다른 곳에서 먼저 바꾼 자료면 충돌로 알린다', async () => {
    saveFlights.mockRejectedValue(new ApiError('PRECONDITION_FAILED', 'error.staleResource'))
    render(<TestScreen />)
    typeName('항공편', 'KE723')
    await pressSave()

    expect(hasStatus(saveBar.conflict)).toBe(true)
})

test('검증에 걸리면 요청하지 않고, 고친 뒤에 날짜만 이어 쳐도 저장한다', async () => {
    render(<TestScreen />)
    typeName('항공편', '')
    await pressSave()
    expect(saveFlights).not.toHaveBeenCalled()
    expect(hasStatus(saveBar.invalid)).toBe(true)

    typeName('항공편', DEFAULT_VALUES.name)
    await waitFor(() => expect(hasStatus(saveBar.invalid)).toBe(false))
    await pressSave(typeDate('항공편', '2026.1.5'))
    expect(saveFlights.mock.calls).toEqual([[{ ...DEFAULT_VALUES, date: '2026-01-05' }]])
})

test('치던 날짜를 먼저 확정해 저장한다', async () => {
    render(<TestScreen />)
    await pressSave(typeDate('항공편', '2026.1.5'))

    expect(saveFlights.mock.calls).toEqual([[{ ...DEFAULT_VALUES, date: '2026-01-05' }]])
})

test('틀린 날짜를 치던 중이면 아무것도 저장하지 않고 알린다', async () => {
    render(<TestScreen />)
    typeName('숙소', '우메다')
    await pressSave(typeDate('항공편', '2026.13.40'))

    expect([saveFlights.mock.calls.length, saveLodgings.mock.calls.length]).toEqual([0, 0])
    expect(hasStatus(saveBar.invalid)).toBe(true)
})

test('올리는 중에는 저장하지 않는다', async () => {
    render(<TestScreen isBlocked />)
    typeName('항공편', 'KE723')
    await pressSave()

    expect(saveFlights).not.toHaveBeenCalled()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: common.save }).disabled).toBe(true)
})

test('저장하는 동안 다시 눌러도 한 번만 보내고, 그 폼의 입력을 막는다', async () => {
    const { promise, resolve } = Promise.withResolvers<Values>()
    saveFlights.mockReturnValue(promise)
    render(<TestScreen />)
    typeName('항공편', 'KE723')
    await pressSave()
    await pressSave()

    const form = getName('항공편').form
    expect(form?.hasAttribute('inert')).toBe(true)

    await act(async () => resolve({ ...DEFAULT_VALUES, name: '서버가 고친 이름' }))
    expect(form?.hasAttribute('inert')).toBe(false)
    expect(saveFlights).toHaveBeenCalledTimes(1)
    expect(getName('항공편').value).toBe('서버가 고친 이름')
})

test('Enter 는 그 폼만 저장한다', async () => {
    render(<TestScreen />)
    typeName('항공편', 'KE723')
    typeName('숙소', '우메다')
    await act(async () => {
        getName('숙소').form?.requestSubmit()
        await Bun.sleep(0)
    })

    expect([saveFlights.mock.calls.length, saveLodgings.mock.calls.length]).toEqual([0, 1])
})

test('바뀐 입력이 있으면 옮기기 전에 묻고, 나가면 되돌린 뒤 옮긴다', async () => {
    render(<TestScreen />)
    fireEvent.click(screen.getByRole('button', { name: '다른 탭' }))
    expect(handleLeave).toHaveBeenCalledTimes(1)

    typeName('항공편', 'KE723')
    fireEvent.click(screen.getByRole('button', { name: '다른 탭' }))
    await pressSave()
    expect([handleLeave.mock.calls.length, saveFlights.mock.calls.length]).toEqual([1, 0])

    fireEvent.click(screen.getByRole('button', { name: LEAVE_TEXT.ko.cancel }))
    expect(getName('항공편').value).toBe('KE723')

    fireEvent.click(screen.getByRole('button', { name: '다른 탭' }))
    fireEvent.click(screen.getByRole('button', { name: LEAVE_TEXT.ko.confirm }))
    expect(handleLeave).toHaveBeenCalledTimes(2)
    expect(getName('항공편').value).toBe(DEFAULT_VALUES.name)
})
