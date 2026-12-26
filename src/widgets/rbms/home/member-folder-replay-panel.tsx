'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { dashboardReplaysQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { DASHBOARD_REPLAYS_LIMIT } from '@entities/rbms/dashboard/dashboard.schema'
import { foldersQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampRow } from '@features/rbms/lamp/lamp-row'
import { Link } from '@shared/i18n/navigation'
import { lampLabel } from '@shared/rbms/constants/clear-lamp'
import { DASHBOARD_FILL_PANEL_CLASS_NAME, DASHBOARD_FOLDERS_SHOWN } from '@shared/rbms/constants/dashboard'
import { FOLDERS_PATH } from '@shared/rbms/constants/route'
import { formatChartTitle } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionMoreLink } from '@shared/ui/section-more-link'

export const MemberFolderReplayPanel: FC = () => {
    const t = useTranslations('pages')
    const folders = useQuery({ ...foldersQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })
    const replays = useQuery({ ...dashboardReplaysQueryOptions(DASHBOARD_REPLAYS_LIMIT), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel title={t('dashboard.folderReplay.title')} className={DASHBOARD_FILL_PANEL_CLASS_NAME}>
            <DashboardSubsection
                title={t('dashboard.folderReplay.folderTitle')}
                end={<SectionMoreLink variant='cell' linkComponent={Link} href={FOLDERS_PATH} label={t('dashboard.folderReplay.viewFolders')} />}>
                <DashboardQueryState
                    query={folders}
                    loadingLabel={t('dashboard.folderReplay.folderLoading')}
                    errorMessage={t('dashboard.folderReplay.folderLoadError')}
                    empty={folders.data?.length === 0 ? <EmptyState size='inline' title={t('dashboard.folderReplay.folderEmpty')} /> : null}>
                    {(rows) => (
                        <RowList label={t('dashboard.folderReplay.folderLabel')} hasClosingLine={false}>
                            {rows
                                .toSorted((left, right) => right.updated_at - left.updated_at)
                                .slice(0, DASHBOARD_FOLDERS_SHOWN)
                                .map(({ id, name, updated_at, item_count }) => (
                                    <ListRow
                                        key={id}
                                        href={`${FOLDERS_PATH}/${encodeURIComponent(id)}`}
                                        linkComponent={Link}
                                        title={name}
                                        description={<EpochTime value={updated_at} />}
                                        trailing={
                                            <span className='text-xs text-foreground tabular-nums'>
                                                {t('dashboard.folderReplay.itemCount', { count: item_count })}
                                            </span>
                                        }
                                    />
                                ))}
                        </RowList>
                    )}
                </DashboardQueryState>
            </DashboardSubsection>
            <DashboardSubsection title={t('dashboard.folderReplay.replayTitle')} className='flex-1 border-t border-border'>
                <DashboardQueryState
                    query={replays}
                    loadingLabel={t('dashboard.folderReplay.replayLoading')}
                    errorMessage={t('dashboard.folderReplay.replayLoadError')}
                    empty={
                        replays.data?.replays.length === 0 ? (
                            <EmptyState size='inline' title={t('dashboard.folderReplay.replayEmpty')} className='flex-1' />
                        ) : null
                    }>
                    {({ replays: rows }) => (
                        <RowList label={t('dashboard.folderReplay.replayLabel')} hasClosingLine={false}>
                            {rows.map(({ id, chart, created_at, clear, ex_score }) => (
                                <LampRow
                                    key={id}
                                    href={`/replays/${encodeURIComponent(id)}`}
                                    title={formatChartTitle(chart, t('shared.untitled'))}
                                    description={<EpochTime value={created_at} />}
                                    lamp={clear}
                                    trailing={
                                        clear !== null && ex_score !== null ? (
                                            <span className='text-xs leading-normal'>
                                                {lampLabel(clear)} <span className='font-mono font-medium tabular-nums'>{formatCount(ex_score)}</span>
                                            </span>
                                        ) : null
                                    }
                                />
                            ))}
                        </RowList>
                    )}
                </DashboardQueryState>
            </DashboardSubsection>
        </DashboardPanel>
    )
}
