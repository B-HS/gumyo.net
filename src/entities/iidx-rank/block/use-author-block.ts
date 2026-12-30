'use client'

import { useBlockUser } from '@entities/iidx-rank/block/block.query'
import { useMyProfile } from '@entities/iidx-rank/profile/profile.query'
import type { UserSummary } from '@entities/iidx-rank/profile/user-summary.dto'
import { hasSucceeded } from '@shared/lib/has-succeeded'

/**
 * Decides whether the viewer can block an author, and blocks one. The profile has to belong to the viewer,
 * because right after an account switch the previous profile can still be cached.
 * @param viewerId - id of the signed-in user, or null for a guest
 */
export const useAuthorBlock = (viewerId: string | null) => {
    const { data: myProfile } = useMyProfile(viewerId !== null)
    const { mutateAsync, isPending } = useBlockUser()
    const myHandle = viewerId !== null && myProfile?.userId === viewerId ? myProfile.handle : null

    return {
        canBlock: ({ handle }: Pick<UserSummary, 'handle'>) => myHandle !== null && myHandle !== handle,
        isBlocking: isPending,
        block: (handle: string) => hasSucceeded(mutateAsync(handle)),
    }
}
