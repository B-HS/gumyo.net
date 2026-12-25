'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { getRecentRecords } from '@entities/iidx-rank/dashboard/dashboard-summary'
import type { MyProfile } from '@entities/iidx-rank/profile/profile.dto'
import { useMyProfile } from '@entities/iidx-rank/profile/profile.query'
import { RecentRecordRow } from '@features/iidx-rank/dashboard-activity/recent-record-row'
import { FittedRowList } from '@features/iidx-rank/fitted-row-list/fitted-row-list'
import { Link } from '@shared/i18n/navigation'
import {
    DASHBOARD_FITTED_LIST_CLASS_NAME,
    DASHBOARD_RECENT_LIST_CLASS_NAME,
    DASHBOARD_RECENT_RECORDS_LIMIT,
    DASHBOARD_WIDE_PANEL_CLASS_NAME,
} from '@shared/iidx-rank/constants/dashboard'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { EmptyState } from '@shared/ui/empty-state'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { HomeRecordsPanel } from '@widgets/iidx-rank/home-dashboard/home-records-panel'

type HomeRecentPanelProps = {
    userId: string
    initialProfile: MyProfile | null
}

const TABLE_PATHNAME = '/table'
const PROFILE_RECORDS_QUERY = '?tab=records'

export const HomeRecentPanel: FC<HomeRecentPanelProps> = ({ userId, initialProfile }) => {
    const t = useTranslations()
    const { data } = useMyProfile(true)
    const myProfile = [data, initialProfile].find((candidate) => candidate?.userId === userId)
    const title = t('home.recentTitle')

    return (
        <HomeRecordsPanel
            userId={userId}
            title={title}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            contentClassName='p-0'
            end={
                <SectionMoreLink
                    variant='cell'
                    linkComponent={Link}
                    href={myProfile ? `${getProfilePathname(myProfile.handle)}${PROFILE_RECORDS_QUERY}` : TABLE_PATHNAME}
                    label={t('home.viewAll')}
                    ariaLabel={t('home.viewAllName', { name: title })}
                />
            }>
            {({ charts, records }) => {
                const recentRecords = getRecentRecords(charts, records, DASHBOARD_RECENT_RECORDS_LIMIT)

                if (recentRecords.length === 0)
                    return (
                        <EmptyState
                            size='inline'
                            title={t('profile.recordsEmptyTitle')}
                            description={t('profile.recordsEmptyDescription')}
                            action={
                                <Button asChild variant='outline' size='sm'>
                                    <Link href={TABLE_PATHNAME}>{t('navigation.checker')}</Link>
                                </Button>
                            }
                        />
                    )

                return (
                    <FittedRowList
                        label={title}
                        items={recentRecords}
                        className={cn(DASHBOARD_FITTED_LIST_CLASS_NAME, DASHBOARD_RECENT_LIST_CLASS_NAME)}>
                        {(record, isInert) => <RecentRecordRow key={record.chartId} record={record} isInert={isInert} />}
                    </FittedRowList>
                )
            }}
        </HomeRecordsPanel>
    )
}
