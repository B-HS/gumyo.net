'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiGaugeAdviceQueryOptions } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.query-options'
import type { AiGaugeAdvice } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.schema'
import { aiJudgeHabitQueryOptions } from '@entities/rbms/ai-judge-habit/ai-judge-habit.query-options'
import type { AiJudgeHabit } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import { AI_GAUGE_LABEL, type AiGaugeName } from '@entities/rbms/ai-play/ai-play-names.constant'
import { aiCredentialsQueryOptions, aiUsageQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { AI_PROVIDER_LABEL } from '@entities/rbms/ai/ai.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiUsageMeter } from '@features/rbms/ai-usage/ai-usage-meter'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { AI_SETTINGS_PATH } from '@shared/rbms/constants/route'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { SectionMoreLink } from '@shared/ui/section-more-link'

const MISSING = '—'
const PERCENT_SCALE = 100
const OFFSET_DECIMALS = 1

const formatShare = (share: number | null) => (share === null ? MISSING : `${Math.round(share * PERCENT_SCALE)}%`)

const formatSignedMs = (ms: number) => `${ms > 0 ? '+' : ''}${ms.toFixed(OFFSET_DECIMALS)} ms`

const findTopRescueGauge = (rescues: AiGaugeAdvice['rescues']) => {
    const playsByGauge = rescues
        .flatMap(({ rescued_by }) => rescued_by)
        .reduce((totals, { gauge, plays }) => totals.set(gauge, (totals.get(gauge) ?? 0) + plays), new Map<AiGaugeName, number>())
    const [top] = [...playsByGauge].toSorted(([, left], [, right]) => right - left)

    return top === undefined ? null : { gauge: AI_GAUGE_LABEL[top[0]], plays: top[1] }
}

export const MemberAiStatusPanel: FC = () => {
    const t = useTranslations('pages.dashboard.aiStatus')
    const { ref, isInView } = useInView()
    const credentials = useQuery({ ...aiCredentialsQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })
    const usage = useQuery({ ...aiUsageQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })
    const habit = useQuery({ ...aiJudgeHabitQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })
    const gauge = useQuery({ ...aiGaugeAdviceQueryOptions(), ...DASHBOARD_QUERY_OPTIONS, enabled: isInView })

    const describeOffset = ({ direction, suggested_shift_ms }: AiJudgeHabit['offset']) => {
        const directionText = t(`offsetDirection.${direction}`)
        return suggested_shift_ms === null ? directionText : t('offsetShift', { direction: directionText, shift: formatSignedMs(suggested_shift_ms) })
    }

    const describeRescues = (rescues: AiGaugeAdvice['rescues']) => {
        const top = findTopRescueGauge(rescues)
        return top === null ? t('gaugeNone') : t('gaugeLine', top)
    }

    return (
        <DashboardPanel
            title={t('title')}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            contentClassName='@container'
            end={<SectionMoreLink variant='cell' linkComponent={Link} href={AI_SETTINGS_PATH} label={t('settings')} />}>
            <div ref={ref} className='grid min-w-0 flex-1 gap-px bg-border @xl:grid-cols-2'>
                <div className='flex min-w-0 flex-col bg-card'>
                    <DashboardQueryState
                        query={credentials}
                        loadingLabel={t('keyLoading')}
                        errorMessage={t('keyLoadError')}
                        className='flex-none border-b border-border px-3.5 py-2.5 text-xs leading-normal'
                        loadingClassName='min-h-10 py-2'>
                        {(keys) =>
                            keys.length > 0 ? (
                                <p>{t('keyRegistered', { providers: keys.map(({ provider }) => AI_PROVIDER_LABEL[provider]).join(', ') })}</p>
                            ) : (
                                <p>
                                    {t('keyMissing')}{' '}
                                    <Link href={AI_SETTINGS_PATH} className='underline underline-offset-2'>
                                        {t('keyRegister')}
                                    </Link>
                                </p>
                            )
                        }
                    </DashboardQueryState>
                    <DashboardQueryState
                        query={usage}
                        loadingLabel={t('usageLoading')}
                        errorMessage={t('usageLoadError')}
                        className='gap-3 p-3.5'
                        loadingClassName='min-h-16'>
                        {({ today, this_month, limits }) => (
                            <>
                                <AiUsageMeter label={t('todayCalls')} used={today.calls} limit={limits.daily_calls} unit={t('callsUnit')} />
                                <AiUsageMeter
                                    label={t('monthTokens')}
                                    used={this_month.input_tokens + this_month.output_tokens}
                                    limit={limits.monthly_token_limit}
                                    unit={t('tokensUnit')}
                                />
                            </>
                        )}
                    </DashboardQueryState>
                </div>
                <div className='flex min-w-0 flex-col bg-card'>
                    <DashboardSubsection title={t('habitTitle')} className='flex-1'>
                        <DashboardQueryState
                            query={habit}
                            loadingLabel={t('habitLoading')}
                            errorMessage={t('habitLoadError')}
                            className='p-3.5'
                            loadingClassName='min-h-10'>
                            {({ notice, fast_slow, offset }) =>
                                notice ? (
                                    <AiDataNotice need={notice.need} />
                                ) : (
                                    <p className='text-xs leading-5 break-keep tabular-nums'>
                                        {t('habitLine', {
                                            fastShare: formatShare(fast_slow.fast_share),
                                            meanOffset: offset.mean_offset_ms === null ? MISSING : formatSignedMs(offset.mean_offset_ms),
                                            suggestion: describeOffset(offset),
                                        })}
                                    </p>
                                )
                            }
                        </DashboardQueryState>
                    </DashboardSubsection>
                    <DashboardSubsection title={t('gaugeTitle')} className='flex-1 border-t border-border'>
                        <DashboardQueryState
                            query={gauge}
                            loadingLabel={t('gaugeLoading')}
                            errorMessage={t('gaugeLoadError')}
                            className='p-3.5'
                            loadingClassName='min-h-10'>
                            {({ notice, rescues }) =>
                                notice ? (
                                    <AiDataNotice need={notice.need} />
                                ) : (
                                    <p className='text-xs leading-5 break-keep tabular-nums'>{describeRescues(rescues)}</p>
                                )
                            }
                        </DashboardQueryState>
                    </DashboardSubsection>
                </div>
            </div>
        </DashboardPanel>
    )
}
