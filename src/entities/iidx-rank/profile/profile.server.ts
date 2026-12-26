import 'server-only'
import { MyProfileSchema, ProfileRecordsSchema, ProfileSchema, UserListSchema } from '@entities/iidx-rank/profile/profile.dto'
import { HandleSchema } from '@entities/iidx-rank/profile/user-summary.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchIidxAsViewer, fetchIidxAsViewerOrNull, fetchIidxPublic, fetchIidxPublicOrNull } from '@shared/iidx-rank/api/iidx-server-request'

const profileSchema = createApiDataSchema(ProfileSchema)

const getProfilePath = (handle: string) => `/profiles/${handle}`

const isHandle = (handle: string) => HandleSchema.safeParse(handle).success

export const getMyProfile = () => fetchIidxAsViewer('/profiles/me', createApiDataSchema(MyProfileSchema))

/** Reads a profile as the current visitor. It is `null` when there is none, when it is private and when nobody can have the handle. */
export const getProfile = async (handle: string) => (isHandle(handle) ? fetchIidxAsViewerOrNull(getProfilePath(handle), profileSchema) : null)

/** Reads a profile for its metadata, which must not depend on who is signed in. */
export const getPublicProfile = async (handle: string) => (isHandle(handle) ? fetchIidxPublicOrNull(getProfilePath(handle), profileSchema) : null)

export const getProfileRecords = (handle: string) =>
    fetchIidxAsViewerOrNull(`${getProfilePath(handle)}/records`, createApiDataSchema(ProfileRecordsSchema))

export const getUserList = (page: number) => fetchIidxPublic('/users', createApiDataSchema(UserListSchema), { page })
