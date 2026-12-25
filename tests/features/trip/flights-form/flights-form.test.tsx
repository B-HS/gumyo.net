import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { FlightInput, FlightValues } from '@entities/trip/trip/trip.validate'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { FlightsForm } = await import('@features/trip/flights-form/flights-form')
const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')

const { flights } = ko.tripEditor
const SAVED_ID = '11111111-1111-4111-8111-111111111111'
const FLIGHT = {
    id: '22222222-2222-4222-8222-222222222222',
    direction: 'outbound',
    label: '출국',
    departCode: 'RKSI',
    departTime: '09:00',
    departTerminal: null,
    arriveCode: 'ICN',
    arriveTime: '11:00',
    arriveTerminal: '제1터미널',
    flightNumber: 'KE724',
    note: null,
} satisfies FlightInput

const saveFlights = mock<(values: FlightValues[]) => Promise<FlightInput[]>>()

const TestScreen: FC<{ defaultValues: FlightInput[] }> = ({ defaultValues }) => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <FlightsForm defaultValues={defaultValues} onSubmit={saveFlights} />
            </FormScope>
        </TooltipProvider>
    )
}

const getField = (label: string) => screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' })

const type = (label: string, value: string) => fireEvent.change(getField(label), { target: { value } })

const save = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    saveFlights.mockReset().mockImplementation(async (values) => values.map((value) => ({ ...value, id: value.id ?? SAVED_ID })))
})

const pickAirport = async (label: string, query: string) => {
    const box = screen.getByRole('combobox', { name: label })
    act(() => box.focus())
    await act(async () => fireEvent.click(box))
    const search = screen.getByRole('combobox', { name: ko.tripEditor.airportSearch })
    fireEvent.change(search, { target: { value: query } })
    fireEvent.keyDown(search, { key: 'Enter' })
    await waitFor(() => expect(document.activeElement === box).toBe(true))
}

test('새 항공편을 저장하고 다시 고쳐 저장하면 받은 id 를 함께 보낸다', async () => {
    render(<TestScreen defaultValues={[]} />)
    expect(screen.getByText(flights.empty)).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: flights.add }))
    type(flights.label, '출국')
    await pickAirport(flights.departAirport, 'icn')
    type(flights.departTime, '16:10')
    await pickAirport(flights.arriveAirport, 'zzz')
    type(flights.arriveTime, '17:55')
    type(flights.note, ' ')
    await save()

    expect(saveFlights.mock.calls).toEqual([
        [
            [
                {
                    direction: 'outbound',
                    label: '출국',
                    departCode: 'ICN',
                    departTime: '16:10',
                    departTerminal: null,
                    arriveCode: 'ZZZ',
                    arriveTime: '17:55',
                    arriveTerminal: null,
                    flightNumber: null,
                    note: null,
                },
            ],
        ],
    ])

    type(flights.flightNumber, 'KE723')
    await save()
    expect(saveFlights.mock.calls.at(1)?.[0]).toMatchObject([{ id: SAVED_ID, departCode: 'ICN', arriveCode: 'ZZZ', flightNumber: 'KE723' }])
})

test('목록에 없는 저장된 코드를 그대로 두고, 바뀐 것이 없으면 저장하지 않는다', async () => {
    render(<TestScreen defaultValues={[FLIGHT]} />)
    expect(screen.getByRole('combobox', { name: flights.departAirport }).textContent).toContain('RKSI')
    await save()
    expect(saveFlights).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(flights.direction), { target: { value: 'inbound' } })
    await save()
    expect(saveFlights.mock.calls).toEqual([[[{ ...FLIGHT, direction: 'inbound' }]]])
})

test('공항을 고르지 않으면 저장하지 않고 그 상자에 알린다', async () => {
    render(<TestScreen defaultValues={[]} />)
    fireEvent.click(screen.getByRole('button', { name: flights.add }))
    await save()

    expect(saveFlights).not.toHaveBeenCalled()
    const airport = screen.getByRole('combobox', { name: flights.departAirport })
    expect(airport.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(airport.getAttribute('aria-describedby') ?? '')?.textContent).toBe(ko.validation.tooSmall)
})
