'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { aiTrainingChartsQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DASHBOARD_MEMBER_GRID_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { MemberAiStatusPanel } from '@widgets/rbms/home/member-ai-status-panel'
import { MemberCalendarPanel } from '@widgets/rbms/home/member-calendar-panel'
import { MemberCommunityPanel } from '@widgets/rbms/home/member-community-panel'
import { MemberDanCoursePanel } from '@widgets/rbms/home/member-dan-course-panel'
import { MemberFolderReplayPanel } from '@widgets/rbms/home/member-folder-replay-panel'
import { MemberGoalPanel } from '@widgets/rbms/home/member-goal-panel'
import { MemberLampPanel } from '@widgets/rbms/home/member-lamp-panel'
import { MemberProfilePanel } from '@widgets/rbms/home/member-profile-panel'
import { MemberRecentPanel } from '@widgets/rbms/home/member-recent-panel'
import { MemberRivalPanel } from '@widgets/rbms/home/member-rival-panel'
import { MemberSummaryPanel } from '@widgets/rbms/home/member-summary-panel'
import { MemberTableProgressPanel } from '@widgets/rbms/home/member-table-progress-panel'
import { MemberTrainingPanel } from '@widgets/rbms/home/member-training-panel'
import { MemberWeaknessPanel } from '@widgets/rbms/home/member-weakness-panel'
import { MemberWeekPanel } from '@widgets/rbms/home/member-week-panel'

type MemberDashboardProps = { loginId: string }

/**
 * The panels of a member in the order they are read. The grid packs them densely, so the widths they ask for have to add up without a gap
 * in the layouts of three and four columns. The training charts are read here too, because the recent plays mark the plays of one.
 */
export const MemberDashboard: FC<MemberDashboardProps> = ({ loginId }) => {
    const { ref, isInView } = useInView()
    const { data: training } = useQuery({ ...aiTrainingChartsQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })

    return (
        <div ref={ref} data-slot='member-dashboard' className={DASHBOARD_MEMBER_GRID_CLASS_NAME}>
            <MemberProfilePanel loginId={loginId} />
            <MemberSummaryPanel />
            <MemberLampPanel loginId={loginId} />
            <MemberTableProgressPanel />
            <MemberCalendarPanel loginId={loginId} />
            <MemberRecentPanel loginId={loginId} trainingSha256s={training?.charts.map(({ sha256 }) => sha256) ?? []} />
            <MemberDanCoursePanel />
            <MemberWeaknessPanel />
            <MemberTrainingPanel />
            <MemberWeekPanel />
            <MemberGoalPanel />
            <MemberRivalPanel />
            <MemberFolderReplayPanel />
            <MemberAiStatusPanel />
            <MemberCommunityPanel />
        </div>
    )
}
