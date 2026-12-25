import { afterAll, beforeAll, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { TripDetail } from '@entities/trip/trip/trip.type'
import type { SidebarInput } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const saveSidebar = mock<(input: SidebarInput) => Promise<{ ids: string[] }>>()

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))
mock.module('@entities/trip/trip/trip.query', () => ({ useSaveSidebar: () => ({ mutateAsync: saveSidebar }) }))

const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { SidebarTab } = await import('@widgets/trip/trip-editor/sidebar-tab')

const LINK_ID = '11111111-1111-4111-8111-111111111111'
const { sidebar } = ko.tripEditor
const DETAIL = {
    id: 'trip-1',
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
    flights: [],
    lodgings: [],
    sidebarLinks: [],
    scheduleKinds: [],
    days: [],
    bookings: [],
    infoSections: [],
} satisfies TripDetail

const TestScreen: FC = () => (
    <TooltipProvider>
        <FormScope scope={useSaveScope()}>
            <SidebarTab tripId={DETAIL.id} detail={DETAIL} isUploadEnabled />
        </FormScope>
    </TooltipProvider>
)

const getLabel = () => screen.getByRole<HTMLInputElement>('textbox', { name: sidebar.label })
const type = (label: string, value: string) => fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } })
const save = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

beforeAll(() => {
    MotionGlobalConfig.skipAnimations = true
})

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

test('저장에 실패하면 입력이 남고, 저장한 뒤의 두 번째 요청에는 받은 링크 id 가 있다', async () => {
    saveSidebar.mockRejectedValueOnce(new ApiError('INTERNAL_ERROR')).mockResolvedValue({ ids: [LINK_ID] })
    render(<TestScreen />)
    fireEvent.click(screen.getByRole('button', { name: sidebar.add }))
    type(sidebar.label, '공식 예매')
    type(sidebar.url, 'https://ticket.example.com')

    await save()
    expect(getLabel().value).toBe('공식 예매')

    await save()
    type(sidebar.label, '예매처')
    await save()
    expect(saveSidebar.mock.calls.map(([{ links }]) => links.map(({ id, label }) => [id, label]))).toEqual([
        [[undefined, '공식 예매']],
        [[undefined, '공식 예매']],
        [[LINK_ID, '예매처']],
    ])
})
