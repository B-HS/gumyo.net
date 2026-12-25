import 'server-only'
import { eq, inArray, type SQL } from 'drizzle-orm'
import { reconcileRows } from '@entities/trip/trip/reconcile-rows'
import { runTripSave } from '@entities/trip/trip/run-trip-save'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import type {
    BookingAttachmentValues,
    BookingValues,
    DestinationValues,
    FlightValues,
    InfoBlockValues,
    InfoSectionValues,
    LodgingValues,
    SidebarLinkValues,
    SidebarValues,
    TripBasicsValues,
} from '@entities/trip/trip/trip.validate'
import { purgeTripUploadObjects } from '@entities/trip/upload/upload-purge.repository'
import { tripUpload } from '@shared/trip/server/db/schema/auth'
import {
    trip,
    tripBooking,
    tripBookingAttachment,
    tripDestination,
    tripFlight,
    tripInfoBlock,
    tripInfoSection,
    tripLodging,
    tripSidebarLink,
} from '@shared/trip/server/db/schema/trip'

type ReconcilableAttachment = Omit<BookingAttachmentValues, 'uploadId'> & { uploadId?: string | null }
type ReconcilableBooking = Omit<BookingValues, 'attachments'> & { attachments: ReconcilableAttachment[] }

export const toTripValues = (basics: TripBasicsValues) => ({
    title: basics.title,
    eyebrow: basics.eyebrow,
    destination: basics.destination,
    departureAirportCode: basics.departureAirportCode,
    startDate: basics.startDate,
    endDate: basics.endDate,
    customNights: basics.customNights,
    customDays: basics.customDays,
    periodNote: basics.periodNote,
    disclaimer: basics.disclaimer,
    verifiedOn: basics.verifiedOn,
    bufferPolicy: basics.bufferPolicy,
    bookingNote: basics.bookingNote,
    footerNote: basics.footerNote,
})

export const reconcileDestinations = async (tx: TripTransaction, tripId: string, items: DestinationValues[]) => {
    const toValues = (item: DestinationValues, sortOrder: number) => ({
        countryCode: item.countryCode,
        city: item.city,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripDestination.id }).from(tripDestination).where(eq(tripDestination.tripId, tripId)),
        items,
        remove: (ids) => tx.delete(tripDestination).where(inArray(tripDestination.id, ids)),
        update: (id, item, index) => tx.update(tripDestination).set(toValues(item, index)).where(eq(tripDestination.id, id)),
        insert: (id, item, index) => tx.insert(tripDestination).values({ ...toValues(item, index), id, tripId }),
    })
}

export const reconcileFlights = async (tx: TripTransaction, tripId: string, items: FlightValues[]) => {
    const toValues = (item: FlightValues, sortOrder: number) => ({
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
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripFlight.id }).from(tripFlight).where(eq(tripFlight.tripId, tripId)),
        items,
        remove: (ids) => tx.delete(tripFlight).where(inArray(tripFlight.id, ids)),
        update: (id, item, index) => tx.update(tripFlight).set(toValues(item, index)).where(eq(tripFlight.id, id)),
        insert: (id, item, index) => tx.insert(tripFlight).values({ ...toValues(item, index), id, tripId }),
    })
}

export const reconcileLodgings = async (tx: TripTransaction, tripId: string, items: LodgingValues[]) => {
    const toValues = (item: LodgingValues, sortOrder: number) => ({
        name: item.name,
        nameLocal: item.nameLocal,
        address: item.address,
        accessNote: item.accessNote,
        checkIn: item.checkIn,
        checkOut: item.checkOut,
        url: item.url,
        note: item.note,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripLodging.id }).from(tripLodging).where(eq(tripLodging.tripId, tripId)),
        items,
        remove: (ids) => tx.delete(tripLodging).where(inArray(tripLodging.id, ids)),
        update: (id, item, index) => tx.update(tripLodging).set(toValues(item, index)).where(eq(tripLodging.id, id)),
        insert: (id, item, index) => tx.insert(tripLodging).values({ ...toValues(item, index), id, tripId }),
    })
}

export const reconcileSidebarLinks = async (tx: TripTransaction, tripId: string, items: SidebarLinkValues[]) => {
    const toValues = (item: SidebarLinkValues, sortOrder: number) => ({
        label: item.label,
        url: item.url,
        description: item.description,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripSidebarLink.id }).from(tripSidebarLink).where(eq(tripSidebarLink.tripId, tripId)),
        items,
        remove: (ids) => tx.delete(tripSidebarLink).where(inArray(tripSidebarLink.id, ids)),
        update: (id, item, index) => tx.update(tripSidebarLink).set(toValues(item, index)).where(eq(tripSidebarLink.id, id)),
        insert: (id, item, index) => tx.insert(tripSidebarLink).values({ ...toValues(item, index), id, tripId }),
    })
}

const findAttachmentUploadKeys = async (tx: TripTransaction, condition: SQL) => {
    const rows = await tx
        .select({ key: tripUpload.key })
        .from(tripBookingAttachment)
        .innerJoin(tripUpload, eq(tripBookingAttachment.uploadId, tripUpload.id))
        .where(condition)
    return rows.map((row) => row.key)
}

const reconcileBookingAttachments = async (tx: TripTransaction, bookingId: string, items: ReconcilableAttachment[]) => {
    const existing = await tx
        .select({ id: tripBookingAttachment.id, uploadId: tripBookingAttachment.uploadId, uploadKey: tripUpload.key })
        .from(tripBookingAttachment)
        .leftJoin(tripUpload, eq(tripBookingAttachment.uploadId, tripUpload.id))
        .where(eq(tripBookingAttachment.bookingId, bookingId))
    const removedKeys: string[] = []
    const toValues = (item: ReconcilableAttachment, sortOrder: number) => ({
        kind: item.kind,
        url: item.url,
        label: item.label,
        uploadId: item.uploadId ?? null,
        sortOrder,
    })
    const ids = await reconcileRows({
        existing,
        items,
        remove: async (removedIds) => {
            removedKeys.push(...existing.flatMap((row) => (removedIds.includes(row.id) && row.uploadKey !== null ? [row.uploadKey] : [])))
            await tx.delete(tripBookingAttachment).where(inArray(tripBookingAttachment.id, removedIds))
        },
        update: async (id, item, index) => {
            const values = toValues(item, index)
            const previous = existing.find((row) => row.id === id)
            if (previous && previous.uploadKey !== null && previous.uploadId !== values.uploadId) removedKeys.push(previous.uploadKey)
            await tx.update(tripBookingAttachment).set(values).where(eq(tripBookingAttachment.id, id))
        },
        insert: (id, item, index) => tx.insert(tripBookingAttachment).values({ ...toValues(item, index), id, bookingId }),
    })
    return { ids, removedKeys }
}

export const reconcileBookings = async (tx: TripTransaction, tripId: string, items: ReconcilableBooking[]) => {
    const removedKeys: string[] = []
    const attachmentIds: string[][] = []
    const saveAttachments = async (bookingId: string, attachments: ReconcilableAttachment[]) => {
        const saved = await reconcileBookingAttachments(tx, bookingId, attachments)
        removedKeys.push(...saved.removedKeys)
        attachmentIds.push(saved.ids)
    }
    const toValues = (item: ReconcilableBooking, sortOrder: number) => ({
        title: item.title,
        whenLabel: item.whenLabel,
        priority: item.priority,
        linkLabel: item.linkLabel,
        linkUrl: item.linkUrl,
        actionNote: item.actionNote,
        planStatus: item.planStatus,
        sortOrder,
    })
    const ids = await reconcileRows({
        existing: await tx.select({ id: tripBooking.id }).from(tripBooking).where(eq(tripBooking.tripId, tripId)),
        items,
        remove: async (removedIds) => {
            removedKeys.push(...(await findAttachmentUploadKeys(tx, inArray(tripBookingAttachment.bookingId, removedIds))))
            await tx.delete(tripBooking).where(inArray(tripBooking.id, removedIds))
        },
        update: async (id, item, index) => {
            await tx.update(tripBooking).set(toValues(item, index)).where(eq(tripBooking.id, id))
            await saveAttachments(id, item.attachments)
        },
        insert: async (id, item, index) => {
            await tx.insert(tripBooking).values({ ...toValues(item, index), id, tripId })
            await saveAttachments(id, item.attachments)
        },
    })
    return { ids, attachmentIds, removedKeys }
}

const reconcileInfoBlocks = async (tx: TripTransaction, sectionId: string, items: InfoBlockValues[]) => {
    const toValues = (item: InfoBlockValues, sortOrder: number) => ({
        kind: item.kind,
        emphasis: item.emphasis,
        text: item.text,
        linkLabel: item.linkLabel,
        linkUrl: item.linkUrl,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripInfoBlock.id }).from(tripInfoBlock).where(eq(tripInfoBlock.sectionId, sectionId)),
        items,
        remove: (ids) => tx.delete(tripInfoBlock).where(inArray(tripInfoBlock.id, ids)),
        update: (id, item, index) => tx.update(tripInfoBlock).set(toValues(item, index)).where(eq(tripInfoBlock.id, id)),
        insert: (id, item, index) => tx.insert(tripInfoBlock).values({ ...toValues(item, index), id, sectionId }),
    })
}

export const reconcileInfoSections = async (tx: TripTransaction, tripId: string, items: InfoSectionValues[]) => {
    const blockIds: string[][] = []
    const toValues = (item: InfoSectionValues, sortOrder: number) => ({ title: item.title, isDefaultOpen: item.isDefaultOpen, sortOrder })
    const ids = await reconcileRows({
        existing: await tx.select({ id: tripInfoSection.id }).from(tripInfoSection).where(eq(tripInfoSection.tripId, tripId)),
        items,
        remove: (removedIds) => tx.delete(tripInfoSection).where(inArray(tripInfoSection.id, removedIds)),
        update: async (id, item, index) => {
            await tx.update(tripInfoSection).set(toValues(item, index)).where(eq(tripInfoSection.id, id))
            blockIds.push(await reconcileInfoBlocks(tx, id, item.blocks))
        },
        insert: async (id, item, index) => {
            await tx.insert(tripInfoSection).values({ ...toValues(item, index), id, tripId })
            blockIds.push(await reconcileInfoBlocks(tx, id, item.blocks))
        },
    })
    return { ids, blockIds }
}

export const saveTripBasics = (tripId: string, basics: TripBasicsValues, destinations: DestinationValues[]) =>
    runTripSave(tripId, async (tx) => {
        await tx.update(trip).set(toTripValues(basics)).where(eq(trip.id, tripId))
        return { ids: await reconcileDestinations(tx, tripId, destinations) }
    })

export const saveFlights = (tripId: string, items: FlightValues[]) =>
    runTripSave(tripId, async (tx) => ({ ids: await reconcileFlights(tx, tripId, items) }))

export const saveLodgings = (tripId: string, items: LodgingValues[]) =>
    runTripSave(tripId, async (tx) => ({ ids: await reconcileLodgings(tx, tripId, items) }))

export const saveSidebar = (tripId: string, { sidebarNote, links }: SidebarValues) =>
    runTripSave(tripId, async (tx) => {
        await tx.update(trip).set({ sidebarNote }).where(eq(trip.id, tripId))
        return { ids: await reconcileSidebarLinks(tx, tripId, links) }
    })

/** Returns the ids of the bookings and, at the same positions, the ids of their attachments. */
export const saveBookings = async (tripId: string, items: BookingValues[]) => {
    const { removedKeys, ...saved } = await runTripSave(tripId, (tx) => reconcileBookings(tx, tripId, items))
    await purgeTripUploadObjects(removedKeys)
    return saved
}

/** Returns the ids of the sections and, at the same positions, the ids of their blocks. */
export const saveInfoSections = (tripId: string, items: InfoSectionValues[]) => runTripSave(tripId, (tx) => reconcileInfoSections(tx, tripId, items))
