'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { dashboardRivalsQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { DASHBOARD_RIVALS_LIMIT } from '@entities/rbms/dashboard/dashboard.schema'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { RivalOvertakeList } from '@features/rbms/dashboard/rival-overtake-list'
import { RivalVersusList } from '@features/rbms/dashboard/rival-versus-list'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { SETTINGS_PATH, SETTINGS_TAB_PARAM } from '@shared/rbms/constants/route'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { EmptyState } from '@shared/ui/empty-state'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { ActivityList } from '@widgets/rbms/home/activity-list'

const RIVAL_SETTINGS_PATH = `${SETTINGS_PATH}?${SETTINGS_TAB_PARAM}=rivals`
const NOTE_CLASS = 'text-2xs leading-4 break-keep text-muted-foreground'

export const MemberRivalPanel: FC = () => {
    const t = useTranslations('pages.dashboard.rival')
    const { ref, isInView } = useInView()
    const rivals = useQuery({ ...dashboardRivalsQueryOptions(DASHBOARD_RIVALS_LIMIT), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })
    const nameById = new Map(rivals.data?.rivals.map(({ login_id, name }) => [login_id, name]))

    return (
        <DashboardPanel
            title={t('title')}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            contentClassName='@container'
            end={<SectionMoreLink variant='cell' linkComponent={Link} href={RIVAL_SETTINGS_PATH} label={t('manage')} />}>
            <div ref={ref} className='flex min-w-0 flex-1 flex-col'>
                <DashboardQueryState
                    query={rivals}
                    loadingLabel={t('loading')}
                    errorMessage={t('loadError')}
                    loadingClassName='min-h-32'
                    empty={
                        rivals.data?.rivals.length === 0 ? (
                            <EmptyState
                                size='section'
                                title={t('empty')}
                                className='flex-1'
                                action={
                                    <Button asChild variant='outline' size='sm'>
                                        <Link href={RIVAL_SETTINGS_PATH}>{t('add')}</Link>
                                    </Button>
                                }
                            />
                        ) : null
                    }>
                    {({ overtakes, versus, recent }) => (
                        <>
                            {overtakes.length > 0 ? (
                                <DashboardSubsection title={t('overtakeTitle')} className='border-b border-border'>
                                    <RivalOvertakeList
                                        rows={overtakes}
                                        label={t('overtakeLabel')}
                                        describeScore={(row) => t('overtakeScore', { rival: row.ex_score, own: row.your_ex_score })}
                                    />
                                    <p className={`border-t border-border px-3.5 py-2 ${NOTE_CLASS}`}>{t('overtakeNote')}</p>
                                </DashboardSubsection>
                            ) : null}
                            <div className='grid min-w-0 flex-1 gap-px bg-border @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]'>
                                <DashboardSubsection title={t('versusTitle')} contentClassName='gap-2.5 p-3.5'>
                                    <RivalVersusList
                                        label={t('versusLabel')}
                                        noCommonLabel={t('noCommon')}
                                        rows={versus.map((row) => ({ ...row, name: nameById.get(row.login_id) ?? row.login_id }))}
                                        describeRow={({ name, wins, draws, losses, common }) =>
                                            t('versusDescription', { name, wins, draws, losses, common })
                                        }
                                    />
                                    <p className={NOTE_CLASS}>{t('versusNote')}</p>
                                </DashboardSubsection>
                                <DashboardSubsection title={t('recentTitle')}>
                                    {recent.length === 0 ? (
                                        <EmptyState size='inline' title={t('recentEmpty')} className='flex-1' />
                                    ) : (
                                        <ActivityList label={t('recentLabel')} rows={recent} />
                                    )}
                                </DashboardSubsection>
                            </div>
                        </>
                    )}
                </DashboardQueryState>
            </div>
        </DashboardPanel>
    )
}
