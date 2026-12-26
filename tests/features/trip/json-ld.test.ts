import { describe, expect, test } from 'bun:test'
import type { PostDetailView } from '@entities/trip/community/community.type'
import type { PublicProfile } from '@entities/trip/profile/profile.type'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import { createPostJsonLd } from '@features/trip/json-ld/post-json-ld'
import { createProfileJsonLd } from '@features/trip/json-ld/profile-json-ld'
import { createTripJsonLd } from '@features/trip/json-ld/trip-json-ld'

const TRIP_URL = 'https://trip.gumyo.net/s/kyoto'
const POST_URL = 'https://trip.gumyo.net/en/boards/qna/post'
const PROFILE_URL = 'https://trip.gumyo.net/en/u/traveler'
const CREATED_AT = '2026-04-01T00:00:00.000Z'
const AUTHOR = { id: 'user-1', name: 'Traveler', username: 'traveler', image: null }

const FLIGHT: PublicTrip['flights'][number] = {
    id: 'flight-1',
    tripId: 'trip-1',
    sortOrder: 0,
    direction: 'outbound',
    label: 'Outbound',
    departCode: 'ICN',
    departTime: '09:30',
    departTerminal: null,
    arriveCode: 'KIX',
    arriveTime: '11:00',
    arriveTerminal: null,
    flightNumber: 'KE123',
    note: null,
}

const LODGING: PublicTrip['lodgings'][number] = {
    id: 'lodging-1',
    tripId: 'trip-1',
    sortOrder: 0,
    name: 'Kyoto Hotel',
    nameLocal: null,
    address: '1 Kyoto St',
    accessNote: null,
    checkIn: null,
    checkOut: null,
    url: 'https://example.com/hotel',
    note: null,
}

const TRIP: PublicTrip = {
    id: 'trip-1',
    ownerId: AUTHOR.id,
    owner: AUTHOR,
    title: 'Kyoto',
    eyebrow: null,
    destination: 'Kyoto',
    departureAirportCode: null,
    startDate: '2026-04-01',
    endDate: '2026-04-05',
    customNights: null,
    customDays: null,
    periodNote: null,
    disclaimer: null,
    verifiedOn: null,
    bufferPolicy: null,
    bookingNote: null,
    footerNote: null,
    sidebarNote: null,
    shareSlug: 'kyoto',
    isPublic: true,
    likeCount: 0,
    revision: 0,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    destinations: [{ id: 'destination-1', tripId: 'trip-1', sortOrder: 0, countryCode: 'JP', city: 'Kyoto', createdAt: new Date(CREATED_AT) }],
    flights: [],
    lodgings: [],
    sidebarLinks: [],
    scheduleKinds: [],
    days: [],
    bookings: [],
    infoSections: [],
}

const POST: PostDetailView = {
    id: 'post',
    title: 'Where should I stay?',
    excerpt: 'Looking for a central hotel.',
    tripId: null,
    trip: null,
    viewCount: 0,
    likeCount: 0,
    commentCount: 2,
    boardKey: 'qna',
    boardKind: 'qna',
    board: { key: 'qna', name: 'Q&A', kind: 'qna' },
    author: AUTHOR,
    hasAcceptedComment: false,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
}

const PROFILE: PublicProfile = { ...AUTHOR, bannerUrl: null, bio: null, points: 0, createdAt: CREATED_AT, isBlocked: false }

describe('여행', () => {
    test('목적지를 일정 목록에 넣고 schema.org 에 없는 칸을 만들지 않는다', () => {
        const [trip, ...rest] = createTripJsonLd(TRIP, TRIP_URL)

        expect(rest).toEqual([])
        expect(trip).toEqual({
            '@type': 'TouristTrip',
            '@id': TRIP_URL,
            'name': 'Kyoto',
            'url': TRIP_URL,
            'description': 'Kyoto',
            'touristType': 'Travel itinerary',
            'itinerary': {
                '@type': 'ItemList',
                'numberOfItems': 1,
                'itemListElement': [{ '@type': 'ListItem', 'position': 1, 'item': { '@type': 'Place', 'name': 'Kyoto' } }],
            },
        })
    })

    test('가는 편의 출발과 오는 편의 도착을 여행의 시각으로 쓴다', () => {
        const inbound = { ...FLIGHT, id: 'flight-2', direction: 'inbound' as const, departTime: '14:00', arriveTime: '16:00' }
        const [trip] = createTripJsonLd({ ...TRIP, flights: [FLIGHT, inbound] }, TRIP_URL)

        expect(trip).toMatchObject({ departureTime: '2026-04-01T09:30:00', arrivalTime: '2026-04-05T16:00:00' })
    })

    test('한 자리 시는 두 자리로 맞추고 시각이 아닌 글은 넣지 않는다', () => {
        const [trip, flight] = createTripJsonLd({ ...TRIP, flights: [{ ...FLIGHT, departTime: '9:30', arriveTime: '25:00' }] }, TRIP_URL)

        expect([trip?.departureTime, flight?.departureTime]).toEqual(['2026-04-01T09:30:00', '2026-04-01T09:30:00'])
        expect(trip).not.toHaveProperty('arrivalTime')
        expect(flight).not.toHaveProperty('arrivalTime')
    })

    test('항공편과 숙소는 여행과 나란한 노드다', () => {
        const [trip, ...rest] = createTripJsonLd({ ...TRIP, flights: [FLIGHT], lodgings: [LODGING] }, TRIP_URL)

        expect(trip).not.toHaveProperty('@graph')
        expect(rest).toEqual([
            {
                '@type': 'Flight',
                '@id': `${TRIP_URL}#flight-flight-1`,
                'flightNumber': 'KE123',
                'name': 'Outbound',
                'departureAirport': { '@type': 'Airport', 'identifier': 'ICN' },
                'arrivalAirport': { '@type': 'Airport', 'identifier': 'KIX' },
                'departureTime': '2026-04-01T09:30:00',
                'arrivalTime': '2026-04-01T11:00:00',
            },
            {
                '@type': 'LodgingBusiness',
                '@id': `${TRIP_URL}#lodging-lodging-1`,
                'name': 'Kyoto Hotel',
                'address': { '@type': 'PostalAddress', 'streetAddress': '1 Kyoto St' },
                'url': 'https://example.com/hotel',
            },
        ])
    })

    test('숙소의 위험한 주소는 넣지 않는다', () => {
        const [, lodging] = createTripJsonLd({ ...TRIP, lodgings: [{ ...LODGING, url: 'javascript:alert(1)' }] }, TRIP_URL)

        expect(lodging).not.toHaveProperty('url')
    })
})

describe('글', () => {
    test('질문이 아닌 글은 Article 이고 글쓴이 주소에는 언어가 붙지 않는다', () => {
        const [article] = createPostJsonLd({ ...POST, boardKind: 'free' }, POST_URL)

        expect(article).toMatchObject({
            '@type': 'Article',
            'author': { '@type': 'Person', 'name': 'Traveler', 'url': 'https://trip.gumyo.net/u/traveler' },
            'publisher': { '@type': 'Organization', 'name': 'Trip', 'url': 'https://trip.gumyo.net/' },
        })
    })

    test('질문은 QAPage 이고 채택된 답변을 넣지 않는다', () => {
        const [question] = createPostJsonLd(POST, POST_URL)

        expect(question).toMatchObject({ '@type': 'QAPage', 'mainEntity': { '@type': 'Question', 'answerCount': 2 } })
        expect(question?.mainEntity).not.toHaveProperty('acceptedAnswer')
    })
})

test('프로필은 가입일과 함께 그 언어의 사이트에 잇고 비운 칸과 위험한 그림 주소를 뺀다', () => {
    const [profile] = createProfileJsonLd({ ...PROFILE, image: 'data:text/html,x' }, PROFILE_URL, 'en')

    expect(profile).toEqual({
        '@type': 'ProfilePage',
        '@id': PROFILE_URL,
        'url': PROFILE_URL,
        'dateCreated': CREATED_AT,
        'isPartOf': { '@type': 'WebSite', '@id': 'https://trip.gumyo.net/en#website', 'name': 'Trip', 'url': 'https://trip.gumyo.net/en' },
        'mainEntity': { '@type': 'Person', 'name': 'Traveler', 'identifier': 'traveler', 'url': PROFILE_URL },
    })
})
