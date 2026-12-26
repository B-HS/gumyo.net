import type { z } from 'zod'
import type { profileSettingsSchema, publicProfileSchema } from '@entities/trip/profile/profile.schema'

export type PublicProfile = z.output<typeof publicProfileSchema>
export type ProfileSettings = z.output<typeof profileSettingsSchema>
