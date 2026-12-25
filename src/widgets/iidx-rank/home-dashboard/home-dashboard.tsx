'use client'

import type { FC } from 'react'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import type { MyProfile } from '@entities/iidx-rank/profile/profile.dto'
import { HomeDashboardSkeleton } from '@widgets/iidx-rank/home-dashboard/home-dashboard-skeleton'
import { HomeGuestDashboard } from '@widgets/iidx-rank/home-dashboard/home-guest-dashboard'
import { HomeMemberDashboard } from '@widgets/iidx-rank/home-dashboard/home-member-dashboard'

type HomeDashboardProps = {
    initialUserId: string | null
    initialProfile: MyProfile | null
}

/**
 * Home of a member or a visitor.
 * @param initialProfile - the profile that the server read. The account menu may already hold the same query as pending, and then the hydrated cache is empty while the server renders.
 */
export const HomeDashboard: FC<HomeDashboardProps> = ({ initialUserId, initialProfile }) => {
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)

    if (!isAligned) return <HomeDashboardSkeleton />
    if (viewerId === null) return <HomeGuestDashboard />

    return <HomeMemberDashboard userId={viewerId} initialProfile={initialProfile} />
}
