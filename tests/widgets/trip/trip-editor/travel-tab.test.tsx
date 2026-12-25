import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { TripDetail } from '@entities/trip/trip/trip.type'
import type { FlightListInput, LodgingListInput } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const saveFlights = mock<(values: FlightListInput) => Promise<{ ids: string[] }>>()
const saveLodgings = mock<(values: LodgingListInput) => Promise<{ ids: string[] }>>()

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))
mock.module('@entities/trip/trip/trip.query', () => ({
    useSaveFlights: () => ({ mutateAsync: saveFlights }),
    useSaveLodgings: () => ({ mutateAsync: saveLodgings }),
}))

const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { TravelTab } = await import('@widgets/trip/trip-editor/travel-tab')

const { flights, lodgings } = ko.tripEditor
const TRIP_ID = 'trip-1'
const [FLIGHT_ID, LODGING_ID, NEW_FLIGHT_ID, NEW_LODGING_ID] = [
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '33333333-3333-4333-8333-333333333333',
    '44444444-4444-4444-8444-444444444444',
]
const DETAIL = {
    id: TRIP_ID,
    ownerId: 'user-1',
    title: '오사카',
    eyebrow: null,
    destination: '오사카',
    departureAirportCode: null,
    startDate: '2026-12-31',
    endDate: '2027-01-02',
    customNights: null,
    customDays: null,
    periodNote: null,
    disclaimer: null,
    verifiedOn: null,
    bufferPolicy: null,
    bookingNote: null,
    footerNote: null,
    sidebarNote: null,
    shareSlug: null,
    isPublic: false,
    likeCount: 0,
    revision: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    viewerRole: 'owner',
    owner: { id: 'user-1', name: '여행자', username: null, image: null },
    destinations: [],
    sidebarLinks: [],
    scheduleKinds: [],
    days: [],
    bookings: [],
    infoSections: [],
    flights: [
        {
            id: FLIGHT_ID,
            tripId: TRIP_ID,
            sortOrder: 0,
            direction: 'outbound',
            label: '출국',
            departCode: 'ICN',
            departTime: '16:10',
            departTerminal: null,
            arriveCode: 'KIX',
            arriveTime: '17:55',
            arriveTerminal: null,
            flightNumber: null,
            note: null,
        },
    ],
    lodgings: [
        {
            id: LODGING_ID,
            tripId: TRIP_ID,
            sortOrder: 0,
            name: '난바 호텔',
            nameLocal: null,
            address: null,
            accessNote: null,
            checkIn: null,
            checkOut: null,
            url: null,
            note: null,
        },
    ],
} satisfies TripDetail

const TestScreen: FC = () => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <TravelTab tripId={TRIP_ID} detail={DETAIL} isUploadEnabled />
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
    saveFlights.mockReset().mockResolvedValue({ ids: [NEW_FLIGHT_ID] })
    saveLodgings.mockReset().mockResolvedValue({ ids: [NEW_LODGING_ID] })
})

test('바뀐 폼만 저장하고, 다음 저장에 받은 id 를 보낸다', async () => {
    render(<TestScreen />)
    type(lodgings.name, '우메다 호텔')
    await save()

    expect(saveFlights).not.toHaveBeenCalled()
    expect(saveLodgings.mock.calls).toMatchObject([[[{ id: LODGING_ID, name: '우메다 호텔' }]]])

    type(flights.label, '첫 비행')
    type(lodgings.name, '교토 호텔')
    await save()
    type(flights.label, '둘째 비행')
    await save()

    expect(saveLodgings.mock.calls.at(1)).toMatchObject([[{ id: NEW_LODGING_ID, name: '교토 호텔' }]])
    expect(saveLodgings).toHaveBeenCalledTimes(2)
    expect(saveFlights.mock.calls).toMatchObject([[[{ id: FLIGHT_ID }]], [[{ id: NEW_FLIGHT_ID, label: '둘째 비행' }]]])
})

test('항공편이 실패해도 숙소를 저장하고, 실패한 이름과 입력을 남긴다', async () => {
    saveFlights.mockRejectedValue(new ApiError('INTERNAL_ERROR'))
    render(<TestScreen />)
    type(flights.label, '첫 비행')
    type(lodgings.name, '우메다 호텔')
    await save()

    expect(saveLodgings).toHaveBeenCalledTimes(1)
    expect(screen.getAllByRole('status').some(({ textContent }) => textContent?.includes(`${flights.title} 저장 실패`))).toBe(true)
    expect(getField(flights.label).value).toBe('첫 비행')

    await save()
    expect([saveFlights.mock.calls.length, saveLodgings.mock.calls.length]).toEqual([2, 1])
})
