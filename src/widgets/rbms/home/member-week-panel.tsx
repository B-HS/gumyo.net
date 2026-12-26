'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiRecommendQueryOptions } from '@entities/rbms/ai-recommend/ai-recommend.query-options'
import { aiWeeklyQueryOptions } from '@entities/rbms/ai-weekly/ai-weekly.query-options'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { Link } from '@shared/i18n/navigation'
import { lampLabel } from '@shared/rbms/constants/clear-lamp'
import { DASHBOARD_CHALLENGES_SHOWN } from '@shared/rbms/constants/dashboard'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { getAiHubPath } from '@shared/rbms/lib/ai-path'
import { EmptyState } from '@shared/ui/empty-state'
import { FactTiles } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionMoreLink } from '@shared/ui/section-more-link'

const formatDelta = (delta: number) => `${delta > 0 ? '+' : ''}${formatCount(delta)}`

export const MemberWeekPanel: FC = () => {
    const t = useTranslations('pages.dashboard.week')
    const { ref, isInView } = useInView()
    const weekly = useQuery({ ...aiWeeklyQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })
    const recommend = useQuery({ ...aiRecommendQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })

    const createTile = (id: 'plays' | 'activeDays' | 'lampUps' | 'newClears', current: number, previous: number) => ({
        id,
        label: t(id),
        value: formatCount(current),
        hint: t('versusPrevious', { delta: formatDelta(current - previous) }),
    })

    return (
        <DashboardPanel
            title={t('title')}
            meta={weekly.data?.week.in_progress ? <span className='shrink-0 text-2xs text-muted-foreground'>{t('inProgress')}</span> : null}
            end={<SectionMoreLink variant='cell' linkComponent={Link} href={getAiHubPath('weekly')} label={t('viewAll')} />}>
            <div ref={ref} className='flex min-w-0 flex-1 flex-col'>
                <div className='@container flex min-w-0 flex-col'>
                    <DashboardQueryState query={weekly} loadingLabel={t('loading')} errorMessage={t('loadError')} loadingClassName='min-h-28'>
                        {({ week, totals, previous, notice }) => (
                            <>
                                <p className='px-3.5 py-2 font-mono text-2xs leading-4 text-muted-foreground tabular-nums'>
                                    {week.start} – {week.end}
                                </p>
                                <FactTiles
                                    label={t('title')}
                                    size='value'
                                    className='grid-cols-2 border-t @md:grid-cols-4'
                                    items={[
                                        createTile('plays', totals.plays, previous.plays),
                                        createTile('activeDays', totals.active_days, previous.active_days),
                                        createTile('lampUps', totals.lamp_ups, previous.lamp_ups),
                                        createTile('newClears', totals.new_clears, previous.new_clears),
                                    ]}
                                />
                                {notice ? (
                                    <div className='border-t border-border p-3.5'>
                                        <AiDataNotice need={notice.need} />
                                    </div>
                                ) : null}
                            </>
                        )}
                    </DashboardQueryState>
                </div>
                <DashboardSubsection title={t('challengeTitle')} className='flex-1 border-t border-border'>
                    <DashboardQueryState
                        query={recommend}
                        loadingLabel={t('challengeLoading')}
                        errorMessage={t('challengeLoadError')}
                        empty={
                            recommend.data?.candidates.length === 0 ? (
                                <EmptyState size='inline' title={t('challengeEmpty')} className='flex-1' />
                            ) : null
                        }>
                        {({ table, candidates }) => (
                            <RowList label={t('challengeLabel')} hasClosingLine={false}>
                                {candidates.slice(0, DASHBOARD_CHALLENGES_SHOWN).map(({ key, md5, level, title, kind, lamp, assist_grade }) => (
                                    <ListRow
                                        key={key}
                                        href={`/charts/${encodeURIComponent(md5)}`}
                                        linkComponent={Link}
                                        title={`${table.symbol}${level} ${title}`}
                                        description={t(`kind.${kind}`)}
                                        trailing={lampLabel(lamp, assist_grade)}
                                    />
                                ))}
                            </RowList>
                        )}
                    </DashboardQueryState>
                </DashboardSubsection>
            </div>
        </DashboardPanel>
    )
}
