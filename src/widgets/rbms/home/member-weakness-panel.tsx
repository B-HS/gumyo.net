'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiProfileQueryOptions } from '@entities/rbms/ai-profile/ai-profile.query-options'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiWeaknessList } from '@features/rbms/ai-weakness/ai-weakness-list'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { DensityLimitMini } from '@features/rbms/dashboard/density-limit-mini'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { getAiHubPath } from '@shared/rbms/lib/ai-path'
import { EmptyState } from '@shared/ui/empty-state'
import { SectionMoreLink } from '@shared/ui/section-more-link'

const WEAKNESSES_SHOWN = 3

/** The three strongest weaknesses and a small density limit chart. The server may have to compute the profile, so it is read once the panel is near the screen. No AI is called. */
export const MemberWeaknessPanel: FC = () => {
    const t = useTranslations('pages.dashboard.weakness')
    const tProfile = useTranslations('pages.ai.profile')
    const { ref, isInView } = useInView()
    const profile = useQuery({ ...aiProfileQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })

    const getNpsText = (nps: number | null) => (nps === null ? tProfile('none') : tProfile('npsValue', { nps }))

    return (
        <DashboardPanel
            title={t('title')}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            contentClassName='@container'
            end={<SectionMoreLink variant='cell' linkComponent={Link} href={getAiHubPath('profile')} label={t('viewProfile')} />}>
            <div ref={ref} className='flex min-w-0 flex-1 flex-col'>
                <DashboardQueryState
                    query={profile}
                    loadingLabel={t('loading')}
                    errorMessage={t('loadError')}
                    loadingClassName='min-h-28'
                    empty={profile.data?.window.plays === 0 ? <EmptyState size='section' title={t('empty')} className='flex-1' /> : null}>
                    {({ weaknesses, density, notice }) => (
                        <div className='grid min-w-0 flex-1 gap-px bg-border @xl:grid-cols-2'>
                            <div className='flex min-w-0 flex-col bg-card'>
                                {weaknesses.length === 0 ? (
                                    <p className='p-3.5 text-xs break-keep text-muted-foreground'>{t('noWeakness')}</p>
                                ) : (
                                    <AiWeaknessList
                                        label={t('listLabel')}
                                        items={weaknesses.slice(0, WEAKNESSES_SHOWN)}
                                        getTrainingHref={(key) => getAiHubPath('training', key)}
                                    />
                                )}
                                {notice ? (
                                    <div className='p-3.5'>
                                        <AiDataNotice need={notice.need} />
                                    </div>
                                ) : null}
                            </div>
                            <DashboardSubsection title={t('densityTitle')} contentClassName='gap-2 p-3.5'>
                                {density.curve.length === 0 ? (
                                    <p className='text-xs break-keep text-muted-foreground'>{tProfile('densityInsufficient')}</p>
                                ) : (
                                    <>
                                        <DensityLimitMini density={density} />
                                        <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>
                                            {t('densityCaption', {
                                                comfort: getNpsText(density.comfort_nps),
                                                limit: getNpsText(density.limit_nps_ex),
                                            })}
                                        </p>
                                    </>
                                )}
                            </DashboardSubsection>
                        </div>
                    )}
                </DashboardQueryState>
            </div>
        </DashboardPanel>
    )
}
