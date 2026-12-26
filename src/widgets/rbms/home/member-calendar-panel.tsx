'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { dashboardCalendarQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { DASHBOARD_CALENDAR_DAYS } from '@entities/rbms/dashboard/dashboard.schema'
import { playerPlayDaysQueryOptions } from '@entities/rbms/player/player.query-options'
import { ActivityCalendar } from '@features/rbms/dashboard/activity-calendar'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { PlayDayChart } from '@features/rbms/play-days/play-day-chart'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { formatHoursMinutes } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'

type MemberCalendarPanelProps = { loginId: string }

export const MemberCalendarPanel: FC<MemberCalendarPanelProps> = ({ loginId }) => {
    const t = useTranslations('pages.dashboard.calendar')
    const calendar = useQuery({ ...dashboardCalendarQueryOptions(DASHBOARD_CALENDAR_DAYS), ...DASHBOARD_QUERY_OPTIONS })
    const playDays = useQuery({ ...playerPlayDaysQueryOptions(loginId), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel title={t('title')} className={DASHBOARD_WIDE_PANEL_CLASS_NAME} contentClassName='@container'>
            <div className='grid min-w-0 flex-1 gap-px bg-border @2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'>
                <DashboardSubsection title={t('calendarTitle')}>
                    <DashboardQueryState
                        query={calendar}
                        loadingLabel={t('calendarLoading')}
                        errorMessage={t('calendarLoadError')}
                        className='gap-2.5 p-3.5'
                        loadingClassName='min-h-32'
                        empty={calendar.data?.total_plays === 0 ? <EmptyState size='section' title={t('calendarEmpty')} className='flex-1' /> : null}>
                        {({ days, active_days, total_plays, streak_days, best_streak_days }) => (
                            <>
                                <ActivityCalendar
                                    days={days}
                                    label={t('calendarLabel', { days: days.length, activeDays: active_days, plays: total_plays })}
                                    getCellLabel={({ date, plays }) => t('cellLabel', { date, plays })}
                                    legend={{ less: t('less'), more: t('more') }}
                                />
                                <dl className='grid grid-cols-2 gap-x-4 gap-y-1 text-xs leading-normal'>
                                    {[
                                        { id: 'streak', label: t('streak'), value: t('days', { days: streak_days }) },
                                        { id: 'bestStreak', label: t('bestStreak'), value: t('days', { days: best_streak_days }) },
                                        { id: 'activeDays', label: t('activeDays'), value: t('days', { days: active_days }) },
                                        { id: 'totalPlays', label: t('totalPlays'), value: formatCount(total_plays) },
                                    ].map(({ id, label, value }) => (
                                        <div key={id} className='flex items-baseline justify-between gap-2'>
                                            <dt className='text-muted-foreground'>{label}</dt>
                                            <dd className='font-medium tabular-nums'>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </>
                        )}
                    </DashboardQueryState>
                </DashboardSubsection>
                <DashboardSubsection title={t('playTimeTitle')}>
                    <DashboardQueryState
                        query={playDays}
                        loadingLabel={t('playTimeLoading')}
                        errorMessage={t('playTimeLoadError')}
                        className='gap-2.5 p-3.5'
                        loadingClassName='min-h-28'
                        empty={playDays.data?.total_plays === 0 ? <EmptyState size='section' title={t('playTimeEmpty')} className='flex-1' /> : null}>
                        {({ days, total_ms }) => (
                            <>
                                <PlayDayChart
                                    days={days.map(({ date, play_ms }) => ({
                                        date,
                                        playMs: play_ms,
                                        label: t('barLabel', { date, time: formatHoursMinutes(play_ms) }),
                                    }))}
                                    listLabel={t('playTimeLabel', { days: days.length })}
                                />
                                <p className='text-xs leading-normal font-medium tabular-nums'>
                                    {t('playTimeTotal', { days: days.length, time: formatHoursMinutes(total_ms) })}
                                </p>
                                <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t('playTimeNote')}</p>
                            </>
                        )}
                    </DashboardQueryState>
                </DashboardSubsection>
            </div>
        </DashboardPanel>
    )
}
