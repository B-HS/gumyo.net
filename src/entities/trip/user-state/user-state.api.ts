import { z } from 'zod'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const tripUserStateSchema = z.object({
    scheduleCheckedIds: z.array(z.string()),
    bookingCheckedIds: z.array(z.string()),
    memos: z.record(z.string(), z.string()),
}) satisfies z.ZodType<TripUserState>

export const fetchTripUserState = async (tripId: string) =>
    clientFetch(`/api/trips/${encodeURIComponent(tripId)}/user-state`, createApiDataSchema(tripUserStateSchema))
