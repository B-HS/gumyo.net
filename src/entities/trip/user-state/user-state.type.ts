import type { z } from 'zod'
import type { tripUserStateSchema } from '@entities/trip/user-state/user-state.schema'

export type TripUserState = z.output<typeof tripUserStateSchema>
