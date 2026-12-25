import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { getTableColumns } from 'drizzle-orm'
import { PUBLIC_TRIP_CACHE_VERSION } from '@shared/trip/constants/cache'
import * as tripTables from '@shared/trip/server/db/schema/trip'

const SLUG = 'osaka'
const revalidateTag = mock()
const revalidatePath = mock()
const unstable_cache = mock<(read: () => Promise<unknown>, key: string[], options: { tags: string[] }) => () => Promise<unknown>>((read) => read)
void mock.module('next/cache', () => ({ revalidateTag, revalidatePath, unstable_cache }))

const findFirst = mock<(query: { with?: object }) => Promise<object | undefined>>()
const readShareSlug = mock(async (): Promise<Array<{ shareSlug: string | null }>> => [])
void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({ query: { trip: { findFirst } }, select: () => ({ from: () => ({ where: readShareSlug }) }) }),
}))

const { getPublicTrip } = await import('@entities/trip/trip/trip.cache')
const { expireTrip } = await import('@entities/trip/trip/expire-trip.server')
const { getTripDetailForUser } = await import('@entities/trip/trip/trip.access')

beforeEach(() => {
    for (const fake of [revalidateTag, revalidatePath, findFirst, readShareSlug]) fake.mockReset()
})

test('공개 여행의 항목이 바뀌면 캐시 버전도 올린다', async () => {
    const listColumns = (table: Parameters<typeof getTableColumns>[0]) => Object.keys(getTableColumns(table)).join(' ')
    const { trip, tripBooking, tripBookingAttachment, tripDay, tripDayFact, tripDayNote, tripDestination, tripFlight } = tripTables
    const { tripInfoBlock, tripInfoSection, tripLodging, tripRoute, tripScheduleItem, tripScheduleKind, tripSidebarLink } = tripTables
    findFirst.mockResolvedValueOnce({ id: 'trip' }).mockResolvedValueOnce(undefined)
    await getPublicTrip(SLUG)

    expect({
        version: PUBLIC_TRIP_CACHE_VERSION,
        relations: Object.keys(findFirst.mock.calls[1]?.[0].with ?? {}).join(' '),
        columns: [trip, tripDestination, tripFlight, tripLodging, tripSidebarLink, tripScheduleKind, tripBooking, tripBookingAttachment].map(
            listColumns,
        ),
        nested: [tripInfoSection, tripInfoBlock, tripDay, tripDayFact, tripRoute, tripScheduleItem, tripDayNote].map(listColumns),
    }).toMatchInlineSnapshot(`
      {
        "columns": [
          "id ownerId title eyebrow destination departureAirportCode startDate endDate customNights customDays periodNote disclaimer verifiedOn bufferPolicy bookingNote footerNote sidebarNote shareSlug isPublic likeCount revision createdAt updatedAt",
          "id tripId sortOrder countryCode city createdAt",
          "id tripId sortOrder direction label departCode departTime departTerminal arriveCode arriveTime arriveTerminal flightNumber note",
          "id tripId sortOrder name nameLocal address accessNote checkIn checkOut url note",
          "id tripId sortOrder label url description",
          "id tripId key label legendLabel colorToken bufferLabel sortOrder",
          "id tripId sortOrder title whenLabel priority linkLabel linkUrl actionNote planStatus",
          "id bookingId sortOrder kind url label uploadId createdBy",
        ],
        "nested": [
          "id tripId sortOrder title isDefaultOpen",
          "id sectionId sortOrder kind emphasis text linkLabel linkUrl",
          "id tripId dayIndex date shortLabel title subtitle overview planHeadline planNote closingHeadline closingNote morningSummary afternoonSummary eveningSummary",
          "id dayId sortOrder label value",
          "id dayId sortOrder origin destination minutes pathText formula",
          "id dayId sortOrder timeLabel title kindId note bufferNote mapQuery",
          "id dayId sortOrder leading linkLabel linkUrl trailing",
        ],
        "relations": "owner destinations flights lodgings sidebarLinks scheduleKinds bookings infoSections days",
        "version": "6",
      }
    `)
})
test('저장이 비우는 태그로 공개 여행을 보관한다', async () => {
    await getPublicTrip(SLUG)
    expect(unstable_cache.mock.lastCall?.[2].tags).toEqual([`trip:share:${SLUG}`])

    readShareSlug.mockResolvedValue([{ shareSlug: SLUG }])
    await expireTrip('trip')
    expect(revalidateTag.mock.calls).toEqual([[`trip:share:${SLUG}`, { expire: 0 }]])
    expect(revalidatePath.mock.calls).toEqual([
        ['/sites/trip/[locale]/(shell)/s/[slug]', 'page'],
        ['/sites/trip/[locale]/(print)/s/[slug]/print', 'page'],
    ])
})

test('공유 주소가 없는 여행은 비울 것이 없다', async () => {
    readShareSlug.mockResolvedValue([{ shareSlug: null }])
    await expireTrip('trip')

    expect(revalidateTag).not.toHaveBeenCalled()
})

describe('getTripDetailForUser', () => {
    test.each([
        { name: '없는 여행', row: undefined, role: null },
        { name: '남의 여행', row: { ownerId: 'other', members: [] }, role: null },
        { name: '보기만 하는 여행', row: { ownerId: 'other', members: [{ role: 'viewer' }] }, role: 'viewer' },
    ])('$name: 편집 권한이 없으면 상세를 읽지 않는다', async ({ row, role }) => {
        findFirst.mockResolvedValueOnce(row)

        expect(await getTripDetailForUser('trip', 'user', 'edit')).toEqual({ role, detail: null })
        expect(findFirst).toHaveBeenCalledTimes(1)
    })

    test('권한이 있으면 상세에 역할을 붙인다', async () => {
        const now = new Date()
        findFirst.mockResolvedValueOnce({ ownerId: 'other', members: [{ role: 'editor' }] })
        findFirst.mockResolvedValueOnce({ id: 'trip', title: 'Osaka', createdAt: now, updatedAt: now })

        expect(await getTripDetailForUser('trip', 'user', 'edit')).toMatchObject({ role: 'editor', detail: { title: 'Osaka', viewerRole: 'editor' } })
    })
})
