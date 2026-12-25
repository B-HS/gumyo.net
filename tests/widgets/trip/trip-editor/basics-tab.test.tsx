import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { TripDetail } from '@entities/trip/trip/trip.type'
import type { TripBasicsFormValues } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const saveBasics = mock<(values: TripBasicsFormValues) => Promise<{ ids: string[]; updatedAt: string }>>()

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))
mock.module('@entities/trip/trip/trip.query', () => ({ useSaveTripBasics: () => ({ mutateAsync: saveBasics }) }))

const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { BasicsTab } = await import('@widgets/trip/trip-editor/basics-tab')

const TRIP_ID = '11111111-1111-4111-8111-111111111111'
const KYOTO_ID = '22222222-2222-4222-8222-222222222222'
const NEW_ID = '33333333-3333-4333-8333-333333333333'
const UPDATED_AT = '2026-10-01T00:00:00.000Z'

const DETAIL = {
    id: TRIP_ID,
    ownerId: 'user-1',
    owner: { id: 'user-1', name: '여행자', username: null, image: null },
    viewerRole: 'owner',
    title: '오사카',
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
    sidebarNote: null,
    isPublic: false,
    shareSlug: null,
    likeCount: 0,
    revision: 0,
    createdAt: UPDATED_AT,
    updatedAt: UPDATED_AT,
    destinations: [{ id: KYOTO_ID, tripId: TRIP_ID, countryCode: 'JP', city: '교토', sortOrder: 0, createdAt: new Date(UPDATED_AT) }],
    flights: [],
    lodgings: [],
    sidebarLinks: [],
    scheduleKinds: [],
    days: [],
    bookings: [],
    infoSections: [],
} satisfies TripDetail

const TestScreen: FC = () => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <BasicsTab tripId={TRIP_ID} detail={DETAIL} isUploadEnabled />
            </FormScope>
        </TooltipProvider>
    )
}

const typeTitle = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: ko.tripEditor.basics.title }), { target: { value } })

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
    saveBasics.mockReset().mockResolvedValue({ ids: [KYOTO_ID, NEW_ID], updatedAt: UPDATED_AT })
})

test('추가한 목적지를 저장한 뒤 다시 저장하면 받은 id 를 보낸다', async () => {
    render(<TestScreen />)
    fireEvent.click(screen.getByRole('button', { name: ko.tripEditor.basics.addCountry }))
    await save()
    expect(saveBasics.mock.calls.at(-1)?.[0].destinations.map(({ id }) => id)).toEqual([KYOTO_ID, undefined])

    typeTitle('교토')
    await save()
    expect(saveBasics).toHaveBeenCalledTimes(2)
    expect(saveBasics.mock.calls.at(-1)?.[0].destinations.map(({ id }) => id)).toEqual([KYOTO_ID, NEW_ID])
})

test('저장에 실패하면 입력과 추가한 행이 남는다', async () => {
    saveBasics.mockRejectedValue(new ApiError('INTERNAL_ERROR'))
    render(<TestScreen />)
    fireEvent.click(screen.getByRole('button', { name: ko.tripEditor.basics.addCountry }))
    typeTitle('교토')
    await save()

    expect(screen.getByRole<HTMLInputElement>('textbox', { name: ko.tripEditor.basics.title }).value).toBe('교토')
    expect(screen.getAllByRole('textbox', { name: ko.tripEditor.basics.city })).toHaveLength(2)
})
