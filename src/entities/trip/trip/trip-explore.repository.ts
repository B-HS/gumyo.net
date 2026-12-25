import 'server-only'
import { and, asc, count, desc, eq, gte, isNotNull, lte, type SQL } from 'drizzle-orm'
import { monthRange, weekRange } from '@entities/trip/trip/explore-date-range'
import type { HomeTrips, PublicTripCard, PublicTripCardPage } from '@entities/trip/trip/trip.type'
import { SITEMAP_ENTITY_LIMIT } from '@shared/constants/sitemap'
import { clampPage, createPagination, getPageOffset } from '@shared/lib/pagination'
import { HOME_TRIP_LIMIT, PAGE_SIZE, type ExploreSort } from '@shared/trip/constants/community'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { trip } from '@shared/trip/server/db/schema/trip'

const FIRST_OFFSET = 0
const MIN_PAGE_COUNT = 1
const POPULAR_SORT: ExploreSort = 'popular'

const RECENT_ORDER = [desc(trip.updatedAt)]
const POPULAR_ORDER = [desc(trip.likeCount), desc(trip.updatedAt)]
const UPCOMING_ORDER = [asc(trip.startDate)]

const findTripCardRows = async (condition: SQL | undefined, orderBy: SQL[], limit: number, offset: number) =>
    getDb().query.trip.findMany({
        where: condition,
        orderBy,
        limit,
        offset,
        with: {
            owner: { columns: { id: true, name: true, username: true, image: true } },
            destinations: { orderBy: (fields, { asc: ascending }) => [ascending(fields.sortOrder)], columns: { countryCode: true, city: true } },
            flights: {
                orderBy: (fields, { asc: ascending }) => [ascending(fields.sortOrder)],
                columns: { direction: true, departCode: true, arriveCode: true },
            },
        },
    })

type TripCardRow = Awaited<ReturnType<typeof findTripCardRows>>[number]

const toPublicTripCard = (row: TripCardRow, shareSlug: string) =>
    ({
        id: row.id,
        title: row.title,
        eyebrow: row.eyebrow,
        destination: row.destination,
        startDate: row.startDate,
        endDate: row.endDate,
        customNights: row.customNights,
        customDays: row.customDays,
        periodNote: row.periodNote,
        shareSlug,
        likeCount: row.likeCount,
        destinations: row.destinations,
        flights: row.flights,
        owner: row.owner,
        updatedAt: row.updatedAt.toISOString(),
    }) satisfies PublicTripCard

const findTripCards = async (condition: SQL | undefined, orderBy: SQL[], limit: number, offset: number) => {
    const rows = await findTripCardRows(condition, orderBy, limit, offset)
    return rows.flatMap((row) => (row.shareSlug === null ? [] : [toPublicTripCard(row, row.shareSlug)]))
}

const countTrips = async (condition: SQL | undefined) => {
    const [row] = await getDb().select({ value: count() }).from(trip).where(condition)
    return row?.value ?? 0
}

export const publicTripCondition = () => and(eq(trip.isPublic, true), isNotNull(trip.shareSlug))

export const findPublicTripCardPage = (condition: SQL | undefined, requestedPage: number, orderBy: SQL[] = RECENT_ORDER) =>
    readForRender(async () => {
        const total = await countTrips(condition)
        const pageCount = Math.max(createPagination({ page: requestedPage, limit: PAGE_SIZE, total }).totalPages, MIN_PAGE_COUNT)
        const page = clampPage(requestedPage, pageCount)
        const items = await findTripCards(condition, orderBy, PAGE_SIZE, getPageOffset(page, PAGE_SIZE))
        return { items, page, pageSize: PAGE_SIZE, total, pageCount } satisfies PublicTripCardPage
    })

export const findPublicTripPage = ({ sort, page }: { sort: ExploreSort; page: number }) =>
    findPublicTripCardPage(publicTripCondition(), page, sort === POPULAR_SORT ? POPULAR_ORDER : RECENT_ORDER)

export const findRecentPublicTrips = (limit: number) => readForRender(() => findTripCards(publicTripCondition(), RECENT_ORDER, limit, FIRST_OFFSET))

/** Lists the most recently updated public trips for the sitemap. */
export const findPublicTripsForSitemap = () =>
    readForRender(() =>
        getDb()
            .select({ shareSlug: trip.shareSlug, updatedAt: trip.updatedAt })
            .from(trip)
            .where(publicTripCondition())
            .orderBy(desc(trip.updatedAt))
            .limit(SITEMAP_ENTITY_LIMIT),
    )

/** Reads the trips of the community home. `today` is the date of the request (`YYYY-MM-DD`) and decides this week and this month. */
export const findPublicTripsForHome = (today: string) =>
    readForRender(async () => {
        const base = publicTripCondition()
        const week = weekRange(today)
        const month = monthRange(today)
        const [thisWeek, thisMonth, recent, popular] = await Promise.all([
            findTripCards(and(base, gte(trip.startDate, week.start), lte(trip.startDate, week.end)), UPCOMING_ORDER, HOME_TRIP_LIMIT, FIRST_OFFSET),
            findTripCards(and(base, gte(trip.startDate, month.start), lte(trip.startDate, month.end)), UPCOMING_ORDER, HOME_TRIP_LIMIT, FIRST_OFFSET),
            findTripCards(base, RECENT_ORDER, HOME_TRIP_LIMIT, FIRST_OFFSET),
            findTripCards(base, POPULAR_ORDER, HOME_TRIP_LIMIT, FIRST_OFFSET),
        ])
        return { thisWeek, thisMonth, recent, popular } satisfies HomeTrips
    })
