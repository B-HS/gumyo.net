import 'server-only'
import { cache } from 'react'
import { postPageSchema } from '@entities/trip/community/community.schema'
import { profileSettingsSchema, publicProfileSchema } from '@entities/trip/profile/profile.schema'
import { publicTripCardPageSchema } from '@entities/trip/trip/trip.schema'
import { createPathIdSchema } from '@shared/api/api-envelope'
import { USERNAME_MAX_LENGTH } from '@shared/trip/constants/auth'
import { readPublicTripApi, readTripAsViewer, readTripAsViewerOrNull } from '@shared/trip/server/hub'

type ProfileList = { username: string; page: number }

const usernamePathSchema = createPathIdSchema(USERNAME_MAX_LENGTH)

const getProfilePath = (username: string) => `/profiles/${encodeURIComponent(username)}`

/** Reads a profile as the visitor sees it, once per render. Resolves to `null` when nobody has the username. */
export const getProfileByUsername = cache(async (username: string) =>
    usernamePathSchema.safeParse(username).success ? readTripAsViewerOrNull(getProfilePath(username), publicProfileSchema) : null,
)

/** Reads the posts of somebody. The list is empty for a visitor who blocked them. */
export const readProfilePosts = ({ username, page }: ProfileList) => readTripAsViewer(`${getProfilePath(username)}/posts`, postPageSchema, { page })

export const readProfileTrips = ({ username, page }: ProfileList) =>
    readPublicTripApi(`${getProfilePath(username)}/trips`, publicTripCardPageSchema, { page })

export const readLikedTrips = ({ username, page }: ProfileList) =>
    readPublicTripApi(`${getProfilePath(username)}/liked-trips`, publicTripCardPageSchema, { page })

/** Reads what the visitor can change in the own profile. */
export const readProfileSettings = () => readTripAsViewer('/me/profile', profileSettingsSchema)
