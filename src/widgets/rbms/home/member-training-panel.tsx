'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { aiTrainingChartsQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_FILL_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { useAiTrainingFocusLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { getAiHubPath, getAiTrainingPath } from '@shared/rbms/lib/ai-path'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionMoreLink } from '@shared/ui/section-more-link'

const CHARTS_SHOWN = 5
const PERCENT_SCALE = 100
const EX_DECIMALS = 1
const TRAINING_PATH = getAiHubPath('training')

const formatExRatio = (ratio: number) => `${(ratio * PERCENT_SCALE).toFixed(EX_DECIMALS)}%`

export const MemberTrainingPanel: FC = () => {
    const t = useTranslations('pages.dashboard.training')
    const { ref, isInView } = useInView()
    const training = useQuery({ ...aiTrainingChartsQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })
    const getFocusLabel = useAiTrainingFocusLabel()

    return (
        <DashboardPanel
            title={t('title')}
            className={DASHBOARD_FILL_PANEL_CLASS_NAME}
            meta={
                training.data ? (
                    <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                        {t('usage', { used: formatCount(training.data.used), limit: formatCount(training.data.limit) })}
                    </span>
                ) : null
            }
            end={<SectionMoreLink variant='cell' linkComponent={Link} href={TRAINING_PATH} label={t('make')} />}>
            <div ref={ref} className='flex min-w-0 flex-1 flex-col'>
                <DashboardQueryState
                    query={training}
                    loadingLabel={t('loading')}
                    errorMessage={t('loadError')}
                    empty={
                        training.data?.charts.length === 0 ? (
                            <EmptyState
                                size='section'
                                title={t('empty')}
                                className='flex-1'
                                action={
                                    <Button asChild variant='outline' size='sm'>
                                        <Link href={TRAINING_PATH}>{t('make')}</Link>
                                    </Button>
                                }
                            />
                        ) : null
                    }>
                    {({ charts }) => (
                        <RowList label={t('listLabel')} hasClosingLine={false}>
                            {charts.slice(0, CHARTS_SHOWN).map(({ id, title, focus_keys, plays, best_ex_ratio }) => (
                                <ListRow
                                    key={id}
                                    href={getAiTrainingPath(id)}
                                    linkComponent={Link}
                                    title={title}
                                    description={focus_keys.length > 0 ? focus_keys.map(getFocusLabel).join(', ') : t('noFocus')}
                                    trailing={
                                        <span className='tabular-nums'>
                                            {[t('plays', { count: plays }), ...(best_ex_ratio === null ? [] : [formatExRatio(best_ex_ratio)])].join(
                                                ' · ',
                                            )}
                                        </span>
                                    }
                                />
                            ))}
                        </RowList>
                    )}
                </DashboardQueryState>
            </div>
        </DashboardPanel>
    )
}
