import { dayMemoSchema } from '@entities/trip/trip/trip.validate'
import { savedMemoSchema, tripUserStateSchema } from '@entities/trip/user-state/user-state.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const getTripApiPath = (tripId: string) => `/api/trips/${encodeURIComponent(tripId)}`

export const fetchTripUserState = async (tripId: string) =>
    clientFetch(`${getTripApiPath(tripId)}/user-state`, createApiDataSchema(tripUserStateSchema))

/**
 * Saves a memo from the browser itself. A Server Action that starts while the screen changes goes to the address of the next screen, which refuses it,
 * and one that starts while the tab closes is cut off.
 */
export const saveDayMemo = async (tripId: string, dayId: string, content: string) =>
    clientFetch(`${getTripApiPath(tripId)}/days/${encodeURIComponent(dayId)}/memo`, createApiDataSchema(savedMemoSchema), {
        method: 'PUT',
        body: dayMemoSchema.parse({ content }),
        keepalive: true,
    })
