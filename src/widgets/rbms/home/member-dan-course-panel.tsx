'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { myDansQueryOptions } from '@entities/rbms/dan/dan.query-options'
import { dashboardCoursesQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { DanBadgeList } from '@features/rbms/dan/dan-badge-list'
import { CourseProgressList } from '@features/rbms/dashboard/course-progress-list'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { Link } from '@shared/i18n/navigation'
import { lampLabel } from '@shared/rbms/constants/clear-lamp'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionMoreLink } from '@shared/ui/section-more-link'

export const MemberDanCoursePanel: FC = () => {
    const t = useTranslations('pages.dashboard.danCourse')
    const dans = useQuery({ ...myDansQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })
    const courses = useQuery({ ...dashboardCoursesQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })
    const hasNoCoursePlay = courses.data?.recent.length === 0 && courses.data.groups.every(({ played }) => played === 0)

    return (
        <DashboardPanel title={t('title')} end={<SectionMoreLink variant='cell' linkComponent={Link} href='/courses' label={t('viewCourses')} />}>
            <DashboardSubsection title={t('danTitle')}>
                <DashboardQueryState
                    query={dans}
                    loadingLabel={t('danLoading')}
                    errorMessage={t('danLoadError')}
                    className='p-3.5'
                    loadingClassName='min-h-16'>
                    {({ systems }) => (
                        <ul aria-label={t('danLabel')} className='flex flex-col gap-1.5'>
                            {systems.map(({ system, name, shown, acquired }) => (
                                <li key={system} className='flex items-center justify-between gap-2 text-xs leading-normal'>
                                    {shown.length > 0 ? (
                                        <DanBadgeList dans={shown} />
                                    ) : (
                                        <span className='truncate text-muted-foreground'>
                                            {name} · {acquired.length > 0 ? t('danHidden') : t('danNone')}
                                        </span>
                                    )}
                                    <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                                        {t('danAcquired', { count: acquired.length })}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </DashboardQueryState>
            </DashboardSubsection>
            <DashboardSubsection title={t('courseTitle')} className='flex-1 border-t border-border'>
                <DashboardQueryState
                    query={courses}
                    loadingLabel={t('courseLoading')}
                    errorMessage={t('courseLoadError')}
                    empty={hasNoCoursePlay ? <EmptyState size='inline' title={t('courseEmpty')} className='flex-1' /> : null}>
                    {({ groups, recent }) => (
                        <>
                            <div className='p-3.5'>
                                <CourseProgressList
                                    groups={groups}
                                    label={t('groupsLabel')}
                                    describeGroup={({ group, cleared, played, total }) => t('groupDescription', { group, cleared, played, total })}
                                />
                            </div>
                            {recent.length > 0 ? (
                                <RowList label={t('recentLabel')} hasClosingLine={false} className='border-t border-border'>
                                    {recent.map(({ course_hash, name, played_at, clear, ex_score }) => (
                                        <ListRow
                                            key={`${course_hash}:${played_at}`}
                                            href={`/courses/${encodeURIComponent(course_hash)}`}
                                            linkComponent={Link}
                                            title={name}
                                            description={<EpochTime value={played_at} />}
                                            trailing={
                                                <span className='text-xs text-foreground'>
                                                    {lampLabel(clear)}{' '}
                                                    <span className='font-mono font-medium tabular-nums'>{formatCount(ex_score)}</span>
                                                </span>
                                            }
                                        />
                                    ))}
                                </RowList>
                            ) : null}
                        </>
                    )}
                </DashboardQueryState>
            </DashboardSubsection>
        </DashboardPanel>
    )
}
