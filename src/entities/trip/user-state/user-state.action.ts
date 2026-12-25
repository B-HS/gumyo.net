'use server'

import { z } from 'zod'
import { runTripAction } from '@entities/trip/trip/run-trip-action'
import { dayMemoSchema, tripIdSchema } from '@entities/trip/trip/trip.validate'
import {
    findBookingTripId,
    findDayTripId,
    findScheduleItemTripId,
    resetDayChecks,
    setBookingCheck,
    setScheduleCheck,
    upsertDayMemo,
} from '@entities/trip/user-state/user-state.repository'
import { ApiError } from '@shared/api/api-error'

const checkedFlagSchema = z.boolean()

const assertBelongsToTrip = (tripId: string, ownerTripId: string | null) => {
    if (ownerTripId !== tripId) throw new ApiError('NOT_FOUND', 'error.itemNotFound')
}

export const toggleScheduleCheckAction = async (tripId: string, itemId: string, checked: boolean) =>
    runTripAction(tripId, 'view', async (id, userId) => {
        const scheduleItemId = tripIdSchema.parse(itemId)
        const flag = checkedFlagSchema.parse(checked)
        assertBelongsToTrip(id, await findScheduleItemTripId(scheduleItemId))
        await setScheduleCheck(scheduleItemId, userId, flag)
        return { id: scheduleItemId, checked: flag }
    })

export const toggleBookingCheckAction = async (tripId: string, bookingId: string, checked: boolean) =>
    runTripAction(tripId, 'view', async (id, userId) => {
        const targetId = tripIdSchema.parse(bookingId)
        const flag = checkedFlagSchema.parse(checked)
        assertBelongsToTrip(id, await findBookingTripId(targetId))
        await setBookingCheck(targetId, userId, flag)
        return { id: targetId, checked: flag }
    })

export const resetDayChecksAction = async (tripId: string, dayId: string) =>
    runTripAction(tripId, 'view', async (id, userId) => {
        const targetDayId = tripIdSchema.parse(dayId)
        assertBelongsToTrip(id, await findDayTripId(targetDayId))
        await resetDayChecks(targetDayId, userId)
        return { id: targetDayId }
    })

export const saveDayMemoAction = async (tripId: string, dayId: string, content: string) =>
    runTripAction(tripId, 'view', async (id, userId) => {
        const targetDayId = tripIdSchema.parse(dayId)
        const memo = dayMemoSchema.parse({ content })
        assertBelongsToTrip(id, await findDayTripId(targetDayId))
        await upsertDayMemo(targetDayId, userId, memo.content)
        return { id: targetDayId, content: memo.content }
    })
