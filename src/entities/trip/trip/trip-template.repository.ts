import 'server-only'
import { eq } from 'drizzle-orm'
import { lockTrip, touchTrip, type TripTransaction } from '@entities/trip/trip/touch-trip'
import {
    reconcileBookings,
    reconcileDestinations,
    reconcileFlights,
    reconcileInfoSections,
    reconcileLodgings,
    reconcileSidebarLinks,
    toTripValues,
} from '@entities/trip/trip/trip-content.repository'
import { insertTemplateDays } from '@entities/trip/trip/trip-day.repository'
import { insertScheduleKinds } from '@entities/trip/trip/trip-kind.repository'
import { findTripDetail, lockTripRevision } from '@entities/trip/trip/trip.repository'
import type { CreatedTrip } from '@entities/trip/trip/trip.type'
import { purgeTripUploadObjects } from '@entities/trip/upload/upload-purge.repository'
import { ApiError } from '@shared/api/api-error'
import { asAirportCode } from '@shared/trip/constants/airports'
import { isCountryCode } from '@shared/trip/constants/countries'
import { DEFAULT_SCHEDULE_KIND_KEY } from '@shared/trip/constants/trip'
import type { TripTemplate } from '@shared/trip/lib/trip-template'
import { getDb } from '@shared/trip/server/db/client'
import { trip, tripDay, tripMember, tripScheduleKind } from '@shared/trip/server/db/schema/trip'

const fillTrip = async (tx: TripTransaction, tripId: string, template: TripTemplate) => {
    await reconcileDestinations(tx, tripId, template.destinations)
    await reconcileFlights(tx, tripId, template.flights)
    await reconcileLodgings(tx, tripId, template.lodgings)
    await reconcileSidebarLinks(tx, tripId, template.sidebarLinks)
    await insertTemplateDays(tx, tripId, template.days, await insertScheduleKinds(tx, tripId, template.scheduleKinds))
    const { removedKeys } = await reconcileBookings(tx, tripId, template.bookings)
    await reconcileInfoSections(tx, tripId, template.infoSections)
    return removedKeys
}

export const createTripFromTemplateInTransaction = async (tx: TripTransaction, ownerId: string, template: TripTemplate) => {
    const id = crypto.randomUUID()
    await tx.insert(trip).values({ ...toTripValues(template), sidebarNote: template.sidebarNote, id, ownerId })
    await tx.insert(tripMember).values({ tripId: id, userId: ownerId, role: 'owner' })
    await fillTrip(tx, id, template)
    return { id } satisfies CreatedTrip
}

export const createTripFromTemplate = (ownerId: string, template: TripTemplate) =>
    getDb().transaction((tx) => createTripFromTemplateInTransaction(tx, ownerId, template))

const replaceTripFromTemplateInTransaction = async (tx: TripTransaction, tripId: string, template: TripTemplate) => {
    await tx
        .update(trip)
        .set({ ...toTripValues(template), sidebarNote: template.sidebarNote })
        .where(eq(trip.id, tripId))
    await tx.delete(tripDay).where(eq(tripDay.tripId, tripId))
    await tx.delete(tripScheduleKind).where(eq(tripScheduleKind.tripId, tripId))
    const removedKeys = await fillTrip(tx, tripId, template)
    await touchTrip(tx, tripId)
    return removedKeys
}

export const replaceTripFromTemplate = async (tripId: string, template: TripTemplate) => {
    const removedKeys = await getDb().transaction(async (tx) => {
        await lockTrip(tx, tripId)
        return replaceTripFromTemplateInTransaction(tx, tripId, template)
    })
    await purgeTripUploadObjects(removedKeys)
    return { id: tripId } satisfies CreatedTrip
}

/** Returns the keys of the uploads that the trip no longer uses. Pass them to `purgeTripUploadObjects` after the commit. */
export const replaceTripFromTemplateIfRevisionUnchangedInTransaction = async (
    tx: TripTransaction,
    tripId: string,
    template: TripTemplate,
    expectedRevision: number,
) => {
    await lockTripRevision(tx, tripId, expectedRevision)
    const removedUploadKeys = await replaceTripFromTemplateInTransaction(tx, tripId, template)
    return { id: tripId, removedUploadKeys } satisfies CreatedTrip & { removedUploadKeys: string[] }
}

export const exportTripTemplate = async (tripId: string) => {
    const detail = await findTripDetail(tripId)
    if (!detail) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
    const kindKeyById = new Map(detail.scheduleKinds.map((kind) => [kind.id, kind.key]))
    return {
        title: detail.title,
        eyebrow: detail.eyebrow,
        destination: detail.destination,
        departureAirportCode: asAirportCode(detail.departureAirportCode),
        startDate: detail.startDate,
        endDate: detail.endDate,
        customNights: detail.customNights,
        customDays: detail.customDays,
        periodNote: detail.periodNote,
        disclaimer: detail.disclaimer,
        verifiedOn: detail.verifiedOn,
        bufferPolicy: detail.bufferPolicy,
        bookingNote: detail.bookingNote,
        footerNote: detail.footerNote,
        sidebarNote: detail.sidebarNote,
        destinations: detail.destinations.flatMap((item) =>
            isCountryCode(item.countryCode) ? [{ countryCode: item.countryCode, city: item.city }] : [],
        ),
        flights: detail.flights.map((item) => ({
            direction: item.direction,
            label: item.label,
            departCode: item.departCode,
            departTime: item.departTime,
            departTerminal: item.departTerminal,
            arriveCode: item.arriveCode,
            arriveTime: item.arriveTime,
            arriveTerminal: item.arriveTerminal,
            flightNumber: item.flightNumber,
            note: item.note,
        })),
        lodgings: detail.lodgings.map((item) => ({
            name: item.name,
            nameLocal: item.nameLocal,
            address: item.address,
            accessNote: item.accessNote,
            checkIn: item.checkIn,
            checkOut: item.checkOut,
            url: item.url,
            note: item.note,
        })),
        sidebarLinks: detail.sidebarLinks.map((link) => ({ label: link.label, url: link.url, description: link.description })),
        scheduleKinds: detail.scheduleKinds.map((kind) => ({
            key: kind.key,
            label: kind.label,
            legendLabel: kind.legendLabel,
            colorToken: kind.colorToken,
            bufferLabel: kind.bufferLabel,
        })),
        days: detail.days.map((day) => ({
            date: day.date,
            shortLabel: day.shortLabel,
            title: day.title,
            subtitle: day.subtitle,
            overview: day.overview,
            planHeadline: day.planHeadline,
            planNote: day.planNote,
            closingHeadline: day.closingHeadline,
            closingNote: day.closingNote,
            morningSummary: day.morningSummary,
            afternoonSummary: day.afternoonSummary,
            eveningSummary: day.eveningSummary,
            facts: day.facts.map((fact) => ({ label: fact.label, value: fact.value })),
            routes: day.routes.map((route) => ({
                origin: route.origin,
                destination: route.destination,
                minutes: route.minutes,
                pathText: route.pathText,
                formula: route.formula,
            })),
            scheduleItems: day.scheduleItems.map((item) => ({
                timeLabel: item.timeLabel,
                title: item.title,
                kind: kindKeyById.get(item.kindId) ?? DEFAULT_SCHEDULE_KIND_KEY,
                note: item.note,
                bufferNote: item.bufferNote,
                mapQuery: item.mapQuery,
            })),
            notes: day.notes.map((note) => ({ leading: note.leading, linkLabel: note.linkLabel, linkUrl: note.linkUrl, trailing: note.trailing })),
        })),
        bookings: detail.bookings.map((item) => ({
            title: item.title,
            whenLabel: item.whenLabel,
            priority: item.priority,
            linkLabel: item.linkLabel,
            linkUrl: item.linkUrl,
            actionNote: item.actionNote,
            planStatus: item.planStatus,
            attachments: item.attachments.map((attachment) => ({ kind: attachment.kind, url: attachment.url, label: attachment.label })),
        })),
        infoSections: detail.infoSections.map((section) => ({
            title: section.title,
            isDefaultOpen: section.isDefaultOpen,
            blocks: section.blocks.map((block) => ({
                kind: block.kind,
                emphasis: block.emphasis,
                text: block.text,
                linkLabel: block.linkLabel,
                linkUrl: block.linkUrl,
            })),
        })),
    } satisfies TripTemplate
}
