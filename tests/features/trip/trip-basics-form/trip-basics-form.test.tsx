import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { TripBasicsFormInput, TripBasicsFormValues } from '@entities/trip/trip/trip.validate'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { TripBasicsForm } = await import('@features/trip/trip-basics-form/trip-basics-form')

const { basics, airportSearch, noneSelected } = ko.tripEditor
const DESTINATION_MAX_COUNT = 20

const DEFAULT_VALUES = {
    title: '오사카 여행 노트',
    eyebrow: null,
    destination: '오사카',
    departureAirportCode: null,
    startDate: '2026-10-01',
    endDate: '2026-10-07',
    customNights: null,
    customDays: null,
    periodNote: null,
    disclaimer: null,
    verifiedOn: null,
    bufferPolicy: null,
    bookingNote: null,
    footerNote: null,
    destinations: [],
} satisfies TripBasicsFormInput

const saveBasics = mock<(values: TripBasicsFormValues) => Promise<TripBasicsFormInput>>()

const TestScreen: FC<{ defaultValues?: TripBasicsFormInput }> = ({ defaultValues = DEFAULT_VALUES }) => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <TripBasicsForm defaultValues={defaultValues} onSubmit={saveBasics} />
            </FormScope>
        </TooltipProvider>
    )
}

const getInput = (label: string) => screen.getByRole<HTMLInputElement>('textbox', { name: label })
const getNumber = (label: string) => screen.getByRole<HTMLInputElement>('spinbutton', { name: label })
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } })
const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const getAirport = () => screen.getByRole('combobox', { name: basics.departureAirport })

const chooseAirport = async (query: string, name: string) => {
    await act(async () => void fireEvent.click(getAirport()))
    type(screen.getByRole('combobox', { name: airportSearch }), query)
    await act(async () => void fireEvent.click(screen.getByRole('option', { name })))
}

const save = () =>
    act(async () => {
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

const getLastSaved = () => saveBasics.mock.calls.at(-1)?.[0]

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    saveBasics.mockReset().mockImplementation(async (values) => values)
})

test('저장된 값을 보이고, 바뀐 것이 없으면 저장하지 않는다', async () => {
    render(<TestScreen />)
    expect([getInput(basics.title).value, getInput(basics.destination).value, getInput(basics.eyebrow).value]).toEqual([
        '오사카 여행 노트',
        '오사카',
        '',
    ])
    expect(screen.queryByRole('button', { name: `${basics.startDate}, 2026.10.01` })).not.toBeNull()
    expect(screen.queryByText(basics.departureAirportHint)).not.toBeNull()

    await save()
    expect(saveBasics).not.toHaveBeenCalled()
})

test('바꾼 값과 추가한 나라를 함께 저장하고, 빈 칸은 null 로 보낸다', async () => {
    render(<TestScreen />)
    type(getInput(basics.title), '교토 여행 노트')
    type(getInput(basics.eyebrow), '2박 3일')
    await press(basics.addCountry)
    type(getInput(basics.city), '오사카')
    await save()

    expect(getLastSaved()).toEqual({
        ...DEFAULT_VALUES,
        title: '교토 여행 노트',
        eyebrow: '2박 3일',
        destinations: [{ countryCode: 'JP', city: '오사카' }],
    })
})

test('날짜를 치다가 바로 저장하면 친 날짜가 들어간다', async () => {
    render(<TestScreen />)
    await press(`${basics.startDate}, 2026.10.01`)
    const input = screen.getByPlaceholderText('YYYY.MM.DD')
    act(() => input.focus())
    type(input, '2026.9.5')
    await save()

    expect(getLastSaved()?.startDate).toBe('2026-09-05')
})

test('확인 기준일은 비울 수 있다', async () => {
    render(<TestScreen defaultValues={{ ...DEFAULT_VALUES, verifiedOn: '2026-09-01' }} />)
    await press(noneSelected)
    await save()

    expect(getLastSaved()?.verifiedOn).toBeNull()
})

describe('박과 일', () => {
    test('하나만 채우면 저장하지 않고, 다시 비우면 오류가 사라진다', async () => {
        render(<TestScreen />)
        type(getNumber(basics.nights), '6')
        await save()
        expect(saveBasics).not.toHaveBeenCalled()
        expect(screen.queryByText(ko.validation.tripLengthPair)).not.toBeNull()

        await act(async () => void type(getNumber(basics.nights), ''))
        expect(screen.queryByText(ko.validation.tripLengthPair)).toBeNull()
    })

    test('함께 채우면 숫자로 저장한다', async () => {
        render(<TestScreen />)
        type(getNumber(basics.nights), '7')
        type(getNumber(basics.days), '5')
        await save()

        expect(getLastSaved()).toEqual({ ...DEFAULT_VALUES, customNights: 7, customDays: 5 })
    })
})

describe('출발 공항', () => {
    test('고르면 코드로 저장한다', async () => {
        render(<TestScreen />)
        await chooseAirport('김해', 'PUS 김해(부산)')
        await save()

        expect(getLastSaved()?.departureAirportCode).toBe('PUS')
    })

    test('저장된 공항을 보이고, 비우면 null 로 저장한다', async () => {
        render(<TestScreen defaultValues={{ ...DEFAULT_VALUES, departureAirportCode: 'KIX' }} />)
        expect(getAirport().textContent).toBe('KIX칸사이(오사카)')

        await chooseAirport('', noneSelected)
        await save()
        expect(getLastSaved()?.departureAirportCode).toBeNull()
    })
})

test('필수 칸이 비면 저장하지 않고 그 칸에 알린다', async () => {
    render(<TestScreen />)
    type(getInput(basics.destination), '')
    await save()

    const field = getInput(basics.destination)
    expect(saveBasics).not.toHaveBeenCalled()
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toBe(ko.validation.required)
})

test('나라가 너무 많아 저장하지 못하면 목록에 이유를 보인다', async () => {
    const destinations = Array.from({ length: DESTINATION_MAX_COUNT }, () => ({ countryCode: 'JP', city: null }) as const)
    render(<TestScreen defaultValues={{ ...DEFAULT_VALUES, destinations }} />)
    await press(basics.addCountry)
    await save()

    expect(saveBasics).not.toHaveBeenCalled()
    expect(screen.queryByText(ko.validation.tooLarge)).not.toBeNull()
})
