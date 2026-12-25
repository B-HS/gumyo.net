import {
    MyProfileSchema,
    ProfileRecordsSchema,
    ProfileSchema,
    type ProfileUpdateInput,
    ProfileUpdateInputSchema,
    UserListSchema,
} from '@entities/iidx-rank/profile/profile.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'

const MY_PROFILE_ENDPOINT = '/api/profiles/me'

const getProfileEndpoint = (handle: string) => `/api/profiles/${encodeURIComponent(handle)}`
const getFollowEndpoint = (handle: string) => `${getProfileEndpoint(handle)}/follow`

export const fetchMyProfile = () => clientFetch(MY_PROFILE_ENDPOINT, createApiDataSchema(MyProfileSchema))

export const updateMyProfile = (userId: string, input: ProfileUpdateInput) =>
    clientFetch(MY_PROFILE_ENDPOINT, createApiDataSchema(MyProfileSchema), {
        method: 'PATCH',
        body: ProfileUpdateInputSchema.parse(input),
        headers: { [VIEWER_ID_HEADER]: userId },
    })

export const fetchProfile = (handle: string) => clientFetch(getProfileEndpoint(handle), createApiDataSchema(ProfileSchema))

export const fetchProfileRecords = (handle: string) => clientFetch(`${getProfileEndpoint(handle)}/records`, createApiDataSchema(ProfileRecordsSchema))

export const followProfile = (handle: string) => clientFetch(getFollowEndpoint(handle), createApiDataSchema(ProfileSchema), { method: 'PUT' })

export const unfollowProfile = (handle: string) => clientFetch(getFollowEndpoint(handle), createApiDataSchema(ProfileSchema), { method: 'DELETE' })

export const fetchUserList = (page: number) => clientFetch(`/api/users?page=${page}`, createApiDataSchema(UserListSchema))
