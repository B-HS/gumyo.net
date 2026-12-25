import 'server-only'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { reconcileRows } from '@entities/trip/trip/reconcile-rows'
import { lockTrip, touchTrip, type TripTransaction } from '@entities/trip/trip/touch-trip'
import type { SavedDay, SavedRow } from '@entities/trip/trip/trip.type'
import type { DayFactValues, DayNoteValues, DayValues, RouteValues, ScheduleItemValues } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import type { TripTemplate } from '@shared/trip/lib/trip-template'
import { getDb } from '@shared/trip/server/db/client'
import { tripDay, tripDayFact, tripDayNote, tripRoute, tripScheduleItem, tripScheduleKind } from '@shared/trip/server/db/schema/trip'

const FIRST_DAY_INDEX = 0

type DayFields = Omit<DayValues, 'id' | 'facts' | 'routes' | 'scheduleItems' | 'notes'>
type DayChildren = Pick<DayValues, 'facts' | 'routes' | 'scheduleItems' | 'notes'>

const toSavedRows = (ids: string[]) => ids.map((id) => ({ id }) satisfies SavedRow)

const toDayValues = (day: DayFields) => ({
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
})

const saveFacts = async (tx: TripTransaction, dayId: string, items: DayFactValues[]) => {
    const toValues = (item: DayFactValues, sortOrder: number) => ({
        label: item.label,
        value: item.value,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripDayFact.id }).from(tripDayFact).where(eq(tripDayFact.dayId, dayId)),
        items,
        remove: (ids) => tx.delete(tripDayFact).where(inArray(tripDayFact.id, ids)),
        update: (id, item, index) => tx.update(tripDayFact).set(toValues(item, index)).where(eq(tripDayFact.id, id)),
        insert: (id, item, index) => tx.insert(tripDayFact).values({ ...toValues(item, index), id, dayId }),
    })
}

const saveRoutes = async (tx: TripTransaction, dayId: string, items: RouteValues[]) => {
    const toValues = (item: RouteValues, sortOrder: number) => ({
        origin: item.origin,
        destination: item.destination,
        minutes: item.minutes,
        pathText: item.pathText,
        formula: item.formula,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripRoute.id }).from(tripRoute).where(eq(tripRoute.dayId, dayId)),
        items,
        remove: (ids) => tx.delete(tripRoute).where(inArray(tripRoute.id, ids)),
        update: (id, item, index) => tx.update(tripRoute).set(toValues(item, index)).where(eq(tripRoute.id, id)),
        insert: (id, item, index) => tx.insert(tripRoute).values({ ...toValues(item, index), id, dayId }),
    })
}

const assertTripScheduleKinds = async (tx: TripTransaction, tripId: string, items: ScheduleItemValues[]) => {
    if (items.length === 0) return
    const kinds = await tx.select({ id: tripScheduleKind.id }).from(tripScheduleKind).where(eq(tripScheduleKind.tripId, tripId))
    const kindIds = new Set(kinds.map((kind) => kind.id))
    if (items.some((item) => !kindIds.has(item.kindId))) throw new ApiError('VALIDATION_ERROR', 'error.kindNotInTrip')
}

const saveScheduleItems = async (tx: TripTransaction, tripId: string, dayId: string, items: ScheduleItemValues[]) => {
    await assertTripScheduleKinds(tx, tripId, items)
    const toValues = (item: ScheduleItemValues, sortOrder: number) => ({
        timeLabel: item.timeLabel,
        title: item.title,
        kindId: item.kindId,
        note: item.note,
        bufferNote: item.bufferNote,
        mapQuery: item.mapQuery,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripScheduleItem.id }).from(tripScheduleItem).where(eq(tripScheduleItem.dayId, dayId)),
        items,
        remove: (ids) => tx.delete(tripScheduleItem).where(inArray(tripScheduleItem.id, ids)),
        update: (id, item, index) => tx.update(tripScheduleItem).set(toValues(item, index)).where(eq(tripScheduleItem.id, id)),
        insert: (id, item, index) => tx.insert(tripScheduleItem).values({ ...toValues(item, index), id, dayId }),
    })
}

const saveDayNotes = async (tx: TripTransaction, dayId: string, items: DayNoteValues[]) => {
    const toValues = (item: DayNoteValues, sortOrder: number) => ({
        leading: item.leading,
        linkLabel: item.linkLabel,
        linkUrl: item.linkUrl,
        trailing: item.trailing,
        sortOrder,
    })
    return reconcileRows({
        existing: await tx.select({ id: tripDayNote.id }).from(tripDayNote).where(eq(tripDayNote.dayId, dayId)),
        items,
        remove: (ids) => tx.delete(tripDayNote).where(inArray(tripDayNote.id, ids)),
        update: (id, item, index) => tx.update(tripDayNote).set(toValues(item, index)).where(eq(tripDayNote.id, id)),
        insert: (id, item, index) => tx.insert(tripDayNote).values({ ...toValues(item, index), id, dayId }),
    })
}

const saveDayChildren = async (tx: TripTransaction, tripId: string, dayId: string, day: DayChildren) => ({
    facts: toSavedRows(await saveFacts(tx, dayId, day.facts)),
    routes: toSavedRows(await saveRoutes(tx, dayId, day.routes)),
    scheduleItems: toSavedRows(await saveScheduleItems(tx, tripId, dayId, day.scheduleItems)),
    notes: toSavedRows(await saveDayNotes(tx, dayId, day.notes)),
})

const resolveKindId = (kindIdByKey: Map<string, string>, key: string) => {
    const kindId = kindIdByKey.get(key)
    if (kindId === undefined) throw new ApiError('VALIDATION_ERROR', 'error.kindNotFound')
    return kindId
}

export const insertTemplateDays = async (tx: TripTransaction, tripId: string, days: TripTemplate['days'], kindIdByKey: Map<string, string>) => {
    for (const [dayIndex, day] of days.entries()) {
        const id = crypto.randomUUID()
        await tx.insert(tripDay).values({ ...toDayValues(day), id, tripId, dayIndex })
        await saveDayChildren(tx, tripId, id, {
            ...day,
            scheduleItems: day.scheduleItems.map(({ kind, ...item }) => ({ ...item, kindId: resolveKindId(kindIdByKey, kind) })),
        })
    }
}

const upsertDay = async (tx: TripTransaction, tripId: string, input: DayValues) => {
    const values = toDayValues(input)
    const inputId = input.id
    if (inputId !== undefined) {
        const existing = await tx
            .select({ id: tripDay.id })
            .from(tripDay)
            .where(and(eq(tripDay.id, inputId), eq(tripDay.tripId, tripId)))
        if (existing.length > 0) {
            await tx.update(tripDay).set(values).where(eq(tripDay.id, inputId))
            return inputId
        }
    }
    const [last] = await tx
        .select({ dayIndex: tripDay.dayIndex })
        .from(tripDay)
        .where(eq(tripDay.tripId, tripId))
        .orderBy(desc(tripDay.dayIndex))
        .limit(1)
    const id = crypto.randomUUID()
    await tx.insert(tripDay).values({ ...values, id, tripId, dayIndex: last === undefined ? FIRST_DAY_INDEX : last.dayIndex + 1 })
    return id
}

export const saveDayInTransaction = async (tx: TripTransaction, tripId: string, input: DayValues) => {
    await lockTrip(tx, tripId)
    const dayId = await upsertDay(tx, tripId, input)
    const children = await saveDayChildren(tx, tripId, dayId, input)
    await touchTrip(tx, tripId)
    return { id: dayId, ...children } satisfies SavedDay
}

export const saveDay = async (tripId: string, input: DayValues) => getDb().transaction((tx) => saveDayInTransaction(tx, tripId, input))

export const deleteDay = async (tripId: string, dayId: string) => {
    await getDb().transaction(async (tx) => {
        await lockTrip(tx, tripId)
        await tx.delete(tripDay).where(and(eq(tripDay.id, dayId), eq(tripDay.tripId, tripId)))
        await touchTrip(tx, tripId)
    })
}

export const reorderDays = async (tripId: string, dayIds: string[]) => {
    await getDb().transaction(async (tx) => {
        await lockTrip(tx, tripId)
        const rows = await tx.select({ id: tripDay.id }).from(tripDay).where(eq(tripDay.tripId, tripId))
        const known = new Set(rows.map((row) => row.id))
        const ordered = dayIds.filter((dayId) => known.has(dayId))
        if (ordered.length !== rows.length || new Set(ordered).size !== rows.length) throw new ApiError('VALIDATION_ERROR', 'error.dayOrderInvalid')
        for (const [index, dayId] of ordered.entries()) {
            await tx
                .update(tripDay)
                .set({ dayIndex: -(index + 1) })
                .where(eq(tripDay.id, dayId))
        }
        for (const [index, dayId] of ordered.entries()) {
            await tx.update(tripDay).set({ dayIndex: index }).where(eq(tripDay.id, dayId))
        }
        await touchTrip(tx, tripId)
    })
}
