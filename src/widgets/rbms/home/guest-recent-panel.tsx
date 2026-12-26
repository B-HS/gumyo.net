'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { recentActivityQueryOptions } from '@entities/rbms/activity/activity.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_FULL_PANEL_CLASS_NAME, DASHBOARD_RECENT_PLAYS_LIMIT } from '@shared/rbms/constants/dashboard'
import { EmptyState } from '@shared/ui/empty-state'
import { ActivityList } from '@widgets/rbms/home/activity-list'

export const GuestRecentPanel: FC = () => {
    const t = useTranslations('browse.home.recent')
    const activity = useQuery({ ...recentActivityQueryOptions(DASHBOARD_RECENT_PLAYS_LIMIT), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel title={t('title')} className={DASHBOARD_FULL_PANEL_CLASS_NAME} foot={<SectionFootnote>{t('note')}</SectionFootnote>}>
            <DashboardQueryState
                query={activity}
                loadingLabel={t('loading')}
                errorMessage={t('loadError')}
                loadingClassName='min-h-64'
                empty={
                    activity.data?.length === 0 ? (
                        <EmptyState
                            size='section'
                            title={t('empty')}
                            action={
                                <Button asChild variant='outline' size='sm'>
                                    <Link href='/guide'>{t('guideButton')}</Link>
                                </Button>
                            }
                        />
                    ) : null
                }>
                {(rows) => <ActivityList label={t('listLabel')} rows={rows} />}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
