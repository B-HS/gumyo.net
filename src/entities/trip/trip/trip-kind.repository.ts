import 'server-only'
import { eq, inArray } from 'drizzle-orm'
import { reconcileRows } from '@entities/trip/trip/reconcile-rows'
import { runTripSave } from '@entities/trip/trip/run-trip-save'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import type { ScheduleKindValues } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import type { TripTemplate } from '@shared/trip/lib/trip-template'
import { tripScheduleItem, tripScheduleKind } from '@shared/trip/server/db/schema/trip'

type Replacements = Readonly<Record<string, string>>

const toScheduleKindValues = (kind: ScheduleKindValues | TripTemplate['scheduleKinds'][number], sortOrder: number) => ({
    key: kind.key,
    label: kind.label,
    legendLabel: kind.legendLabel,
    colorToken: kind.colorToken,
    bufferLabel: kind.bufferLabel,
    sortOrder,
})

export const insertScheduleKinds = async (tx: TripTransaction, tripId: string, kinds: TripTemplate['scheduleKinds']) => {
    const kindIdByKey = new Map<string, string>()
    for (const [index, kind] of kinds.entries()) {
        const id = crypto.randomUUID()
        await tx.insert(tripScheduleKind).values({ ...toScheduleKindValues(kind, index), id, tripId })
        kindIdByKey.set(kind.key, id)
    }
    return kindIdByKey
}

const findKeptKind = (removedId: string, replacements: Replacements, keptIds: ReadonlySet<string>) => {
    const visitedIds = new Set([removedId])
    let id = replacements[removedId]
    while (id !== undefined && !keptIds.has(id) && !visitedIds.has(id)) {
        visitedIds.add(id)
        id = replacements[id]
    }
    return id !== undefined && keptIds.has(id) ? id : null
}

const replaceScheduleKindUsage = async (tx: TripTransaction, removedId: string, keptId: string | null) => {
    const [used] = await tx.select({ id: tripScheduleItem.id }).from(tripScheduleItem).where(eq(tripScheduleItem.kindId, removedId)).limit(1)
    if (used === undefined) return
    if (keptId === null) throw new ApiError('VALIDATION_ERROR', 'error.replacementKindRequired')
    await tx.update(tripScheduleItem).set({ kindId: keptId }).where(eq(tripScheduleItem.kindId, removedId))
}

/** `replacements` maps a removed kind to the one that takes its schedule items. A replacement may be removed too, then its own replacement counts. */
export const saveScheduleKinds = (tripId: string, items: ScheduleKindValues[], replacements: Replacements) =>
    runTripSave(tripId, async (tx) => {
        const removedIds: string[] = []
        const ids = await reconcileRows({
            existing: await tx.select({ id: tripScheduleKind.id }).from(tripScheduleKind).where(eq(tripScheduleKind.tripId, tripId)),
            items,
            remove: async (idsToRemove) => removedIds.push(...idsToRemove),
            update: (id, item, index) => tx.update(tripScheduleKind).set(toScheduleKindValues(item, index)).where(eq(tripScheduleKind.id, id)),
            insert: (id, item, index) => tx.insert(tripScheduleKind).values({ ...toScheduleKindValues(item, index), id, tripId }),
        })
        const keptIds = new Set(ids)
        for (const removedId of removedIds) await replaceScheduleKindUsage(tx, removedId, findKeptKind(removedId, replacements, keptIds))
        if (removedIds.length > 0) await tx.delete(tripScheduleKind).where(inArray(tripScheduleKind.id, removedIds))
        return { ids }
    })
