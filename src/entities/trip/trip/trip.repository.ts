import 'server-only'
import { count, eq } from 'drizzle-orm'
import { lockTrip, type TripTransaction } from '@entities/trip/trip/touch-trip'
import { reconcileDestinations, toTripValues } from '@entities/trip/trip/trip-content.repository'
import { insertScheduleKinds } from '@entities/trip/trip/trip-kind.repository'
import { resolveTripRole } from '@entities/trip/trip/trip.role'
import type { CreatedTrip, PublicTrip, TripSummary } from '@entities/trip/trip/trip.type'
import type { DestinationValues, TripBasicsValues } from '@entities/trip/trip/trip.validate'
import { purgeTripUploadObjects } from '@entities/trip/upload/upload-purge.repository'
import { ApiError } from '@shared/api/api-error'
import { getDefaultScheduleKinds } from '@shared/trip/constants/trip'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { tripUpload } from '@shared/trip/server/db/schema/auth'
import { trip, tripBooking, tripBookingAttachment, tripDay, tripMember } from '@shared/trip/server/db/schema/trip'

const DEFAULT_LOCALE = 'ko'

export const findTripSummariesForUser = (userId: string, ownedOnly = false, page?: { page: number; pageSize: number }) =>
    readForRender(async () => {
        const db = getDb()
        const memberTripIds = db.select({ tripId: tripMember.tripId }).from(tripMember).where(eq(tripMember.userId, userId))
        const rows = await db.query.trip.findMany({
            where: (fields, { eq: equals, or, inArray: within }) =>
                ownedOnly ? equals(fields.ownerId, userId) : or(equals(fields.ownerId, userId), within(fields.id, memberTripIds)),
            orderBy: (fields, { desc }) => [desc(fields.startDate), desc(fields.createdAt)],
            ...(page ? { limit: page.pageSize, offset: (page.page - 1) * page.pageSize } : {}),
            with: {
                members: { where: (fields, { eq: equals }) => equals(fields.userId, userId), columns: { role: true } },
                favorites: { where: (fields, { eq: equals }) => equals(fields.userId, userId), columns: { sortOrder: true } },
                destinations: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)], columns: { countryCode: true, city: true } },
                flights: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)], columns: { direction: true, departCode: true, arriveCode: true } },
                bookings: { columns: { id: true } },
                days: { columns: { id: true }, with: { scheduleItems: { columns: { id: true } } } },
            },
        })
        return rows.map(
            (row) =>
                ({
                    id: row.id,
                    title: row.title,
                    eyebrow: row.eyebrow,
                    destination: row.destination,
                    departureAirportCode: row.departureAirportCode,
                    startDate: row.startDate,
                    endDate: row.endDate,
                    customNights: row.customNights,
                    customDays: row.customDays,
                    periodNote: row.periodNote,
                    role: resolveTripRole({ ownerId: row.ownerId, memberRole: row.members[0]?.role ?? null }, userId) ?? 'viewer',
                    dayCount: row.days.length,
                    scheduleCount: row.days.reduce((total, day) => total + day.scheduleItems.length, 0),
                    bookingCount: row.bookings.length,
                    updatedAt: row.updatedAt.toISOString(),
                    isFavorite: row.favorites.length > 0,
                    destinations: row.destinations,
                    flights: row.flights,
                }) satisfies TripSummary,
        )
    })

export const countOwnedTripsForUser = async (userId: string) => {
    const [row] = await getDb()
        .select({ total: count(trip.id) })
        .from(trip)
        .where(eq(trip.ownerId, userId))
    return Number(row?.total ?? 0)
}

export const findTripDetail = (tripId: string) =>
    readForRender(async () => {
        const row = await getDb().query.trip.findFirst({
            where: (fields, { eq: equals }) => equals(fields.id, tripId),
            with: {
                owner: { columns: { id: true, name: true, username: true, image: true } },
                destinations: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                flights: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                lodgings: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                sidebarLinks: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                scheduleKinds: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                bookings: {
                    orderBy: (fields, { asc }) => [asc(fields.sortOrder)],
                    with: { attachments: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] } },
                },
                infoSections: {
                    orderBy: (fields, { asc }) => [asc(fields.sortOrder)],
                    with: { blocks: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] } },
                },
                days: {
                    orderBy: (fields, { asc }) => [asc(fields.dayIndex)],
                    with: {
                        facts: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                        routes: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                        scheduleItems: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                        notes: { orderBy: (fields, { asc }) => [asc(fields.sortOrder)] },
                    },
                },
            },
        })
        if (!row) return null
        const { createdAt, updatedAt, ...rest } = row
        return { ...rest, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() } satisfies PublicTrip
    })

const findPublicTripIdBySlug = (slug: string) =>
    readForRender(async () => {
        const row = await getDb().query.trip.findFirst({
            where: (fields, { and, eq: equals }) => and(equals(fields.shareSlug, slug), equals(fields.isPublic, true)),
            columns: { id: true },
        })
        return row?.id ?? null
    })

export const findPublicTripBySlug = async (slug: string) => {
    const tripId = await findPublicTripIdBySlug(slug)
    if (tripId === null) return null
    return findTripDetail(tripId)
}

export const createTripInTransaction = async (
    tx: TripTransaction,
    ownerId: string,
    basics: TripBasicsValues,
    destinations: DestinationValues[],
    locale = DEFAULT_LOCALE,
) => {
    const id = crypto.randomUUID()
    await tx.insert(trip).values({ ...toTripValues(basics), id, ownerId })
    await tx.insert(tripMember).values({ tripId: id, userId: ownerId, role: 'owner' })
    await insertScheduleKinds(tx, id, getDefaultScheduleKinds(locale))
    await reconcileDestinations(tx, id, destinations)
    return { id } satisfies CreatedTrip
}

export const createTrip = (ownerId: string, basics: TripBasicsValues, destinations: DestinationValues[], locale = DEFAULT_LOCALE) =>
    getDb().transaction((tx) => createTripInTransaction(tx, ownerId, basics, destinations, locale))

/** Locks the trip and rejects the request when somebody has saved it after `expectedRevision` was read. */
export const lockTripRevision = async (tx: TripTransaction, tripId: string, expectedRevision: number) => {
    await lockTrip(tx, tripId)
    const [current] = await tx.select({ revision: trip.revision }).from(trip).where(eq(trip.id, tripId)).for('update')
    if (current?.revision !== expectedRevision) throw new ApiError('PRECONDITION_FAILED', 'error.staleResource')
}

/** Removes the days first. Their schedule items hold the schedule kinds of the trip, so MySQL refuses to cascade from the trip to the kinds before them. */
const removeTrip = async (tx: TripTransaction, tripId: string) => {
    const uploads = await tx
        .select({ key: tripUpload.key })
        .from(tripBookingAttachment)
        .innerJoin(tripBooking, eq(tripBookingAttachment.bookingId, tripBooking.id))
        .innerJoin(tripUpload, eq(tripBookingAttachment.uploadId, tripUpload.id))
        .where(eq(tripBooking.tripId, tripId))
    await tx.delete(tripDay).where(eq(tripDay.tripId, tripId))
    await tx.delete(trip).where(eq(trip.id, tripId))
    return uploads.map((upload) => upload.key)
}

export const deleteTrip = async (tripId: string) => {
    await purgeTripUploadObjects(await getDb().transaction((tx) => removeTrip(tx, tripId)))
}

/** Returns the keys of the uploads of the trip. Pass them to `purgeTripUploadObjects` after the commit. */
export const deleteTripIfRevisionUnchangedInTransaction = async (tx: TripTransaction, tripId: string, expectedRevision: number) => {
    await lockTripRevision(tx, tripId, expectedRevision)
    return removeTrip(tx, tripId)
}
