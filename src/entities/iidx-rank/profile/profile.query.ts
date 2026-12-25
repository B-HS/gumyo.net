'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { followProfile, unfollowProfile, updateMyProfile } from '@entities/iidx-rank/profile/profile.api'
import type { ProfileUpdateInput } from '@entities/iidx-rank/profile/profile.dto'
import {
    myProfileQueryOptions,
    profileQueryOptions,
    profileRecordsQueryOptions,
    userListQueryOptions,
} from '@entities/iidx-rank/profile/profile.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

const PROFILE_SAVE_SCOPE_ID = 'profile-save'

export const useMyProfile = (enabled: boolean) => useQuery({ ...myProfileQueryOptions(), enabled })

export const useProfile = (handle: string, enabled: boolean) => useQuery({ ...profileQueryOptions(handle), enabled })

export const useProfileRecords = (handle: string) => useQuery(profileRecordsQueryOptions(handle))

export const useUserList = (page: number) => useQuery(userListQueryOptions(page))

/**
 * Saves the profile of the signed-in user. A failure shows no toast, so the form has to show it.
 * @param userId - owner of the profile on the screen. The server refuses the save when another account has signed in since.
 */
export const useUpdateMyProfile = (userId: string) => {
    const t = useTranslations('settings')

    return useToastMutation({
        mutationFn: (input: ProfileUpdateInput) => updateMyProfile(userId, input),
        successMessage: t('saveSuccess'),
        invalidate: [IIDX_QUERY_KEY.PROFILE.ALL, IIDX_QUERY_KEY.USERS.ALL, IIDX_QUERY_KEY.BOARD.ALL],
        scope: { id: PROFILE_SAVE_SCOPE_ID },
    })
}

export const useToggleFollow = (handle: string) => {
    const t = useTranslations('social')

    return useToastMutation({
        mutationFn: (shouldFollow: boolean) => (shouldFollow ? followProfile(handle) : unfollowProfile(handle)),
        successMessage: ({ isFollowing }) => (isFollowing ? t('followSuccess') : t('unfollowSuccess')),
        toErrorMessage: () => t('followError'),
        invalidate: [IIDX_QUERY_KEY.PROFILE.ALL],
    })
}
