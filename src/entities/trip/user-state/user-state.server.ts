import 'server-only'
import { tripUserStateSchema } from '@entities/trip/user-state/user-state.schema'
import { readTripAsViewer } from '@shared/trip/server/hub'

export const readTripUserState = (tripId: string) => readTripAsViewer(`/trips/${encodeURIComponent(tripId)}/user-state`, tripUserStateSchema)
