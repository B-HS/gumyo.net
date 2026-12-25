import { queryOptions } from '@tanstack/react-query'
import type { MyProfile, Profile, ProfileRecords, UserList } from '@entities/iidx-rank/profile/profile.dto'
import { fetchMyProfile, fetchProfile, fetchProfileRecords, fetchUserList } from '@entities/iidx-rank/profile/profile.api'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const myProfileQueryOptions = (queryFn: () => Promise<MyProfile> = fetchMyProfile) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.PROFILE.ME, queryFn })

export const profileQueryOptions = (handle: string, queryFn: () => Promise<Profile> = () => fetchProfile(handle)) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.PROFILE.DETAIL(handle), queryFn })

export const profileRecordsQueryOptions = (handle: string, queryFn: () => Promise<ProfileRecords> = () => fetchProfileRecords(handle)) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.PROFILE.RECORDS(handle), queryFn })

export const userListQueryOptions = (page: number, queryFn: () => Promise<UserList> = () => fetchUserList(page)) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.USERS.LIST(page), queryFn })
