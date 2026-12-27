'use server'

import { z } from 'zod'
import { createTripPath, runTripAction } from '@entities/trip/trip/run-trip-action'
import { savedRowSchema } from '@entities/trip/trip/trip.schema'
import { tripIdSchema } from '@entities/trip/trip/trip.validate'
import { savedCheckSchema } from '@entities/trip/user-state/user-state.schema'

const checkedFlagSchema = z.boolean()

export const toggleScheduleCheckAction = async (tripId: string, itemId: string, checked: boolean) =>
    runTripAction({
        createRequest: () => ({
            method: 'PUT',
            path: createTripPath(tripId, 'schedule-items', tripIdSchema.parse(itemId), 'check'),
            body: { checked: checkedFlagSchema.parse(checked) },
        }),
        schema: savedCheckSchema,
    })

export const toggleBookingCheckAction = async (tripId: string, bookingId: string, checked: boolean) =>
    runTripAction({
        createRequest: () => ({
            method: 'PUT',
            path: createTripPath(tripId, 'bookings', tripIdSchema.parse(bookingId), 'check'),
            body: { checked: checkedFlagSchema.parse(checked) },
        }),
        schema: savedCheckSchema,
    })

export const resetDayChecksAction = async (tripId: string, dayId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: createTripPath(tripId, 'days', tripIdSchema.parse(dayId), 'checks') }),
        schema: savedRowSchema,
    })
