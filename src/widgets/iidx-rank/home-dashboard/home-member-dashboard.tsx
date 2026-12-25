import type { FC } from 'react'
import type { MyProfile } from '@entities/iidx-rank/profile/profile.dto'
import { DASHBOARD_GRID_CLASS_NAME } from '@shared/iidx-rank/constants/dashboard'
import { HomeBoardPanel } from '@widgets/iidx-rank/home-dashboard/home-board-panel'
import { HomeLampPanel } from '@widgets/iidx-rank/home-dashboard/home-lamp-panel'
import { HomeProfilePanel } from '@widgets/iidx-rank/home-dashboard/home-profile-panel'
import { HomeRadarPanel } from '@widgets/iidx-rank/home-dashboard/home-radar-panel'
import { HomeRankPanel } from '@widgets/iidx-rank/home-dashboard/home-rank-panel'
import { HomeRecentPanel } from '@widgets/iidx-rank/home-dashboard/home-recent-panel'

type HomeMemberDashboardProps = {
    userId: string
    initialProfile: MyProfile | null
}

export const HomeMemberDashboard: FC<HomeMemberDashboardProps> = ({ userId, initialProfile }) => (
    <div className={DASHBOARD_GRID_CLASS_NAME}>
        <HomeProfilePanel userId={userId} initialProfile={initialProfile} />
        <HomeRadarPanel />
        <HomeLampPanel userId={userId} />
        <HomeRankPanel userId={userId} />
        <HomeRecentPanel userId={userId} initialProfile={initialProfile} />
        <HomeBoardPanel userId={userId} />
    </div>
)
