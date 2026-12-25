import { describe, expect, test } from 'bun:test'
import type { TripDetail } from '@entities/trip/trip/trip.type'
import type { BookingValues, InfoSectionValues } from '@entities/trip/trip/trip.validate'
import {
    toBasicsDefaults,
    toDayDefaults,
    toDayDraft,
    toDayHeading,
    toSavedBookings,
    toSavedInfoSections,
} from '@widgets/trip/trip-editor/trip-editor.mapper'

const TRIP_ID = 'trip-1'
const DAY = {
    id: 'day-1',
    tripId: TRIP_ID,
    dayIndex: 0,
    date: '2026-12-31',
    shortLabel: '12.31',
    title: '도착',
    subtitle: null,
    overview: null,
    planHeadline: null,
    planNote: null,
    closingHeadline: null,
    closingNote: null,
    morningSummary: null,
    afternoonSummary: null,
    eveningSummary: null,
    facts: [{ id: 'fact-1', dayId: 'day-1', sortOrder: 0, label: '숙소', value: '난바' }],
    routes: [],
    scheduleItems: [],
    notes: [],
} satisfies TripDetail['days'][number]
const DETAIL = {
    id: TRIP_ID,
    ownerId: 'user-1',
    title: '오사카',
    eyebrow: null,
    destination: '오사카',
    departureAirportCode: 'ZZZ',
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
    destinations: [{ id: 'destination-1', tripId: TRIP_ID, countryCode: 'JP', city: '오사카', sortOrder: 0, createdAt: new Date(0) }],
    flights: [],
    lodgings: [],
    sidebarLinks: [],
    scheduleKinds: [],
    days: [DAY],
    bookings: [],
    infoSections: [],
} satisfies TripDetail

describe('상세를 폼 값으로 바꾸기', () => {
    test('목적지의 id 를 남기고 목록에 없는 공항은 비운다', () => {
        const { destinations, departureAirportCode } = toBasicsDefaults(DETAIL)

        expect(destinations).toEqual([{ id: 'destination-1', countryCode: 'JP', city: '오사카' }])
        expect(departureAirportCode).toBeNull()
    })

    test('날짜의 행에는 폼이 쓰는 값만 남긴다', () => {
        expect(toDayDefaults(DAY).facts).toEqual([{ id: 'fact-1', label: '숙소', value: '난바' }])
    })

    test('새 날짜는 마지막 날의 다음 날이고, 날짜가 없으면 시작일이다', () => {
        expect(toDayDraft(DETAIL)).toMatchObject({ date: '2027-01-01', shortLabel: '01.01' })
        expect(toDayDraft({ ...DETAIL, days: [] })).toMatchObject({ date: '2026-12-31', shortLabel: '12.31' })
    })

    test('날짜 제목에 두 자리 순서를 붙인다', () => {
        expect(toDayHeading(DAY, 0)).toBe('01 12.31 도착')
    })
})

describe('저장한 id 를 폼 값에 넣기', () => {
    test('예매와 첨부의 같은 자리에 넣고 나머지 값은 그대로 둔다', () => {
        const attachment = { kind: 'link', url: 'https://example.com', label: '예매', uploadId: null } as const
        const booking = {
            title: '항공권',
            whenLabel: null,
            priority: 'p1',
            linkLabel: null,
            linkUrl: null,
            actionNote: null,
            planStatus: null,
            attachments: [],
        } satisfies BookingValues

        expect(
            toSavedBookings([booking, { ...booking, id: 'old', attachments: [attachment, attachment] }], {
                ids: ['b-1', 'old'],
                attachmentIds: [[], ['a-1', 'a-2']],
            }),
        ).toEqual([
            { ...booking, id: 'b-1' },
            {
                ...booking,
                id: 'old',
                attachments: [
                    { ...attachment, id: 'a-1' },
                    { ...attachment, id: 'a-2' },
                ],
            },
        ])
    })

    test('여행 정보의 섹션과 블록에 넣는다', () => {
        const block = { kind: 'paragraph', emphasis: null, text: '본문', linkLabel: null, linkUrl: null } as const
        const section = { title: '교통', isDefaultOpen: false, blocks: [block] } satisfies InfoSectionValues

        expect(toSavedInfoSections([section], { ids: ['s-1'], blockIds: [['i-1']] })).toEqual([
            { ...section, id: 's-1', blocks: [{ ...block, id: 'i-1' }] },
        ])
    })
})
