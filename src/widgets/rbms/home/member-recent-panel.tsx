'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { playerRecentQueryOptions } from '@entities/rbms/player/player.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { ScoreRow } from '@features/rbms/score/score-row'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { getPlayerPath } from '@shared/rbms/constants/route'
import { getAiPlayPath } from '@shared/rbms/lib/ai-path'
import { formatChartTitle } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { RowList } from '@shared/ui/row-list'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { MEMBER_RECENT_PARAMS } from '@widgets/rbms/home/member-recent-params.constant'

type MemberRecentPanelProps = {
    loginId: string
    /** Charts that were made for training. Their plays are marked. */
    trainingSha256s: readonly string[]
}

export const MemberRecentPanel: FC<MemberRecentPanelProps> = ({ loginId, trainingSha256s }) => {
    const t = useTranslations('pages')
    const recent = useQuery({ ...playerRecentQueryOptions(loginId, MEMBER_RECENT_PARAMS), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel
            title={t('dashboard.recent.title')}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            end={<SectionMoreLink variant='cell' linkComponent={Link} href={getPlayerPath(loginId)} label={t('dashboard.recent.viewAll')} />}
            foot={<SectionFootnote>{t('dashboard.recent.note')}</SectionFootnote>}>
            <DashboardQueryState
                query={recent}
                loadingLabel={t('dashboard.recent.loading')}
                errorMessage={t('dashboard.recent.loadError')}
                empty={recent.data?.data.length === 0 ? <EmptyState size='section' title={t('dashboard.recent.empty')} className='flex-1' /> : null}>
                {({ data: rows }) => (
                    <RowList label={t('dashboard.recent.listLabel')} hasClosingLine={false}>
                        {rows.map((row) => (
                            <ScoreRow
                                key={row.score_id}
                                href={`/charts/${row.chart.sha256}`}
                                title={formatChartTitle(row.chart, t('shared.untitled'))}
                                subtitle={
                                    trainingSha256s.includes(row.chart.sha256)
                                        ? `${t('dashboard.recent.training')} · ${row.chart.artist}`
                                        : row.chart.artist
                                }
                                lamp={row.clear}
                                assistGrade={row.assist_grade}
                                exScore={row.ex_score}
                                minBp={row.minbp}
                                playedAt={row.played_at}
                                isScratchAuto={row.scratch_auto}
                                action={{ href: getAiPlayPath(row.score_id), label: t('dashboard.recent.coach') }}
                            />
                        ))}
                    </RowList>
                )}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
