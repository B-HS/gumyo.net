import { beforeEach, describe, expect, mock, test } from 'bun:test'
import {
    bookingListSchema,
    destinationListSchema,
    flightListSchema,
    infoSectionListSchema,
    lodgingListSchema,
    sidebarSchema,
} from '@entities/trip/trip/trip.validate'
import {
    trip,
    tripBooking,
    tripBookingAttachment,
    tripDay,
    tripDestination,
    tripFlight,
    tripInfoBlock,
    tripInfoSection,
    tripLodging,
    tripSidebarLink,
} from '@shared/trip/server/db/schema/trip'
import { createFakeTripDb } from '@tests/support/trip/fake-trip-db'

type Table = Parameters<typeof db.read>[0]
type SaveCase = { name: string; table: Table; items: object[]; save: (items: object[]) => Promise<{ ids: string[]; updatedAt: string }> }

const TRIP_ID = 'trip'
const DAY_IDS = ['first', 'second', 'third']

const db = createFakeTripDb()
void mock.module('@shared/trip/server/db/client', () => ({ getDb: db.getDb }))
const purgeTripUploadObjects = mock<(keys: string[]) => Promise<void>>(async () => {})
void mock.module('@entities/trip/upload/upload-purge.repository', () => ({ purgeTripUploadObjects }))

const { saveBookings, saveFlights, saveInfoSections, saveLodgings, saveSidebar, reconcileDestinations } =
    await import('@entities/trip/trip/trip-content.repository')
const { runTripSave } = await import('@entities/trip/trip/run-trip-save')
const { reorderDays } = await import('@entities/trip/trip/trip-day.repository')

const TABLES = [tripBooking, tripBookingAttachment, tripDestination, tripFlight, tripInfoBlock, tripInfoSection, tripLodging, tripSidebarLink]

const readIds = (table: Table) => db.read(table).map((row) => String(row.id))

beforeEach(() => {
    for (const table of TABLES) db.store(table, [])
    db.store(trip, [{ id: TRIP_ID, updatedAt: new Date(0), revision: 0 }])
    db.store(
        tripDay,
        DAY_IDS.map((id, dayIndex) => ({ id, tripId: TRIP_ID, dayIndex })),
    )
    db.removedIds.length = 0
    purgeTripUploadObjects.mockClear()
})

describe('저장한 행의 id', () => {
    const flight = { direction: 'outbound', label: 'A', departCode: 'ICN', departTime: '09:00', arriveCode: 'KIX', arriveTime: '11:00' }

    test.each<SaveCase>([
        {
            name: '목적지',
            table: tripDestination,
            items: [{ countryCode: 'JP' }, { countryCode: 'KR' }],
            save: (items: object[]) =>
                runTripSave(TRIP_ID, async (tx) => ({ ids: await reconcileDestinations(tx, TRIP_ID, destinationListSchema.parse(items)) })),
        },
        {
            name: '항공',
            table: tripFlight,
            items: [flight, { ...flight, label: 'B' }],
            save: (items: object[]) => saveFlights(TRIP_ID, flightListSchema.parse(items)),
        },
        {
            name: '숙소',
            table: tripLodging,
            items: [{ name: 'A' }, { name: 'B' }],
            save: (items: object[]) => saveLodgings(TRIP_ID, lodgingListSchema.parse(items)),
        },
        {
            name: '옆 칸 링크',
            table: tripSidebarLink,
            items: [
                { label: 'A', url: 'https://example.test/a' },
                { label: 'B', url: 'https://example.test/b' },
            ],
            save: (items: object[]) => saveSidebar(TRIP_ID, sidebarSchema.parse({ links: items })),
        },
    ])('$name: 돌려준 id 로 순서를 바꿔 다시 저장해도 행이 그대로다', async ({ table, items, save }) => {
        const first = await save(items)
        expect(first.ids).toEqual(readIds(table))
        expect(new Date(first.updatedAt).getTime()).toBeGreaterThan(0)

        const reversed = items.map((item, index) => ({ ...item, id: first.ids[index] })).toReversed()
        const second = await save(reversed)
        expect(second.ids).toEqual(first.ids.toReversed())
        expect(db.removedIds).toEqual([])
        expect(db.read(table)).toHaveLength(items.length)
    })

    test('예매와 첨부를 두 번 저장해도 지우고 다시 넣지 않는다', async () => {
        const attachments = [{ url: 'https://example.test/a' }, { url: 'https://example.test/b' }]
        const first = await saveBookings(TRIP_ID, bookingListSchema.parse([{ title: 'A' }, { title: 'B', attachments }]))
        const input = [
            { title: 'A', id: first.ids[0] },
            { title: 'B2', id: first.ids[1], attachments: attachments.map((item, index) => ({ ...item, id: first.attachmentIds[1]?.[index] })) },
        ]
        const second = await saveBookings(TRIP_ID, bookingListSchema.parse(input))

        expect([second.ids, second.attachmentIds]).toEqual([first.ids, first.attachmentIds])
        expect(first.attachmentIds.map((ids) => ids.length)).toEqual([0, 2])
        expect(db.removedIds).toEqual([])
        expect(db.read(tripBooking).map((row) => row.title)).toEqual(['A', 'B2'])
    })

    test('안내와 블록을 두 번 저장해도 지우고 다시 넣지 않는다', async () => {
        const first = await saveInfoSections(TRIP_ID, infoSectionListSchema.parse([{ title: 'A', blocks: [{ text: 'a' }, { text: 'b' }] }]))
        const blocks = first.blockIds[0]?.map((id) => ({ id, text: 'c' }))
        const second = await saveInfoSections(TRIP_ID, infoSectionListSchema.parse([{ title: 'A', id: first.ids[0], blocks }]))

        expect([second.ids, second.blockIds]).toEqual([first.ids, first.blockIds])
        expect(db.removedIds).toEqual([])
    })

    test('다른 여행의 id 를 보내면 그 행을 고치지 않고 새로 넣는다', async () => {
        db.store(tripBooking, [{ id: '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f10', tripId: 'other', title: 'other' }])
        const saved = await saveBookings(TRIP_ID, bookingListSchema.parse([{ title: 'mine', id: '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f10' }]))

        expect(saved.ids).not.toContain('7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f10')
        expect(db.read(tripBooking).map((row) => row.title)).toEqual(['other', 'mine'])
    })
})

test('지운 첨부와 바꾼 첨부의 파일만 저장이 끝난 뒤에 정리한다', async () => {
    const { ids, attachmentIds } = await saveBookings(
        TRIP_ID,
        bookingListSchema.parse([{ title: 'A', attachments: ['a', 'b', 'c'].map((name) => ({ url: `https://example.test/${name}` })) }]),
    )
    db.store(
        tripBookingAttachment,
        db.read(tripBookingAttachment).map((row, index) => ({ ...row, uploadId: `upload-${index}`, uploadKey: `key-${index}` })),
    )
    db.store(trip, [{ id: TRIP_ID, updatedAt: new Date(0), revision: 0 }])
    purgeTripUploadObjects.mockImplementationOnce(async () => {
        expect(db.read(trip)[0]?.updatedAt).not.toEqual(new Date(0))
    })
    const kept = { url: 'https://example.test/b', id: attachmentIds[0]?.[1], uploadId: null }
    await saveBookings(TRIP_ID, bookingListSchema.parse([{ title: 'A', id: ids[0], attachments: [kept] }]))

    expect(purgeTripUploadObjects.mock.lastCall?.[0].toSorted()).toEqual(['key-0', 'key-1', 'key-2'])
})

describe('reorderDays', () => {
    const readOrder = () =>
        db
            .read(tripDay)
            .toSorted((a, b) => Number(a.dayIndex) - Number(b.dayIndex))
            .map((row) => row.id)

    test.each([
        ['같은 날짜를 두 번 넣음', ['first', 'second', 'second']],
        ['모두 넣고 하나를 한 번 더 넣음', ['first', 'second', 'third', 'first']],
        ['날짜가 빠짐', ['first', 'second']],
    ])('%s: 거절하고 순서를 그대로 둔다', async (_, dayIds) => {
        await expect(reorderDays(TRIP_ID, dayIds)).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: 'error.dayOrderInvalid' })
        expect(readOrder()).toEqual(DAY_IDS)
    })

    test('보낸 순서로 바꾼다', async () => {
        await reorderDays(TRIP_ID, ['third', 'first', 'second'])
        expect(readOrder()).toEqual(['third', 'first', 'second'])
    })
})
