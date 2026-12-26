import { tripUserStateSchema } from '@entities/trip/user-state/user-state.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

export const fetchTripUserState = async (tripId: string) =>
    clientFetch(`/api/trips/${encodeURIComponent(tripId)}/user-state`, createApiDataSchema(tripUserStateSchema))
