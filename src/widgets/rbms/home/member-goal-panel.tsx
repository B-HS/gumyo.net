'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { aiGoalsQueryOptions } from '@entities/rbms/ai-goal/ai-goal.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { Link } from '@shared/i18n/navigation'
import { toPercent } from '@shared/lib/math'
import { DASHBOARD_FILL_PANEL_CLASS_NAME, DASHBOARD_GOALS_SHOWN } from '@shared/rbms/constants/dashboard'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { getAiHubPath } from '@shared/rbms/lib/ai-path'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { SectionMoreLink } from '@shared/ui/section-more-link'

const GOALS_PATH = getAiHubPath('goals')

export const MemberGoalPanel: FC = () => {
    const t = useTranslations('pages.dashboard.goal')
    const tKind = useTranslations('pages.ai.goalForm.goalKind')
    const { ref, isInView } = useInView()
    const goals = useQuery({ ...aiGoalsQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })

    return (
        <DashboardPanel
            title={t('title')}
            className={DASHBOARD_FILL_PANEL_CLASS_NAME}
            end={<SectionMoreLink variant='cell' linkComponent={Link} href={GOALS_PATH} label={t('manage')} />}>
            <div ref={ref} className='flex min-w-0 flex-1 flex-col'>
                <DashboardQueryState
                    query={goals}
                    loadingLabel={t('loading')}
                    errorMessage={t('loadError')}
                    className='gap-3 p-3.5'
                    empty={
                        goals.data?.length === 0 ? (
                            <EmptyState
                                size='section'
                                title={t('empty')}
                                className='flex-1'
                                action={
                                    <Button asChild variant='outline' size='sm'>
                                        <Link href={GOALS_PATH}>{t('create')}</Link>
                                    </Button>
                                }
                            />
                        ) : null
                    }>
                    {(rows) => (
                        <>
                            <ul aria-label={t('listLabel')} className='flex flex-col gap-3'>
                                {rows.slice(0, DASHBOARD_GOALS_SHOWN).map(({ id, params, progress }) => (
                                    <li key={id}>
                                        {progress ? (
                                            <LabeledProgress
                                                label={t('progressLabel', { label: progress.label })}
                                                labelText={progress.label}
                                                value={toPercent(progress.achieved, Math.max(0, progress.target))}
                                                valueText={
                                                    progress.done ? (
                                                        <Badge variant='outline'>{t('done')}</Badge>
                                                    ) : (
                                                        `${formatCount(progress.achieved)} / ${formatCount(progress.target)}`
                                                    )
                                                }
                                            />
                                        ) : (
                                            <p className='truncate text-2xs leading-4 text-muted-foreground'>{tKind(params.kind)}</p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                            {rows.length > DASHBOARD_GOALS_SHOWN ? (
                                <p className='text-2xs leading-4 text-muted-foreground'>
                                    {t('more', { count: rows.length - DASHBOARD_GOALS_SHOWN })}
                                </p>
                            ) : null}
                        </>
                    )}
                </DashboardQueryState>
            </div>
        </DashboardPanel>
    )
}
