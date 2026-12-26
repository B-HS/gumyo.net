'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { useInterpretAiRecommend } from '@entities/rbms/ai-recommend/ai-recommend.query'
import { aiRecommendQueryOptions } from '@entities/rbms/ai-recommend/ai-recommend.query-options'
import type { AiRecommend } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiChartCandidateList } from '@features/rbms/ai/ai-chart-candidate-list'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { Section } from '@shared/ui/section'

const MAX_CANDIDATES = 10
const NEARBY_LEVELS = 2
const PERCENT_SCALE = 100

const listNearbyLevels = ({ frontier, levels }: AiRecommend) => {
    const index = levels.findIndex(({ level }) => level === frontier?.level)
    return index < 0 ? [] : levels.slice(Math.max(0, index - NEARBY_LEVELS), index + NEARBY_LEVELS + 1)
}

/** The charts to try next. The server picks them by level and lamp, and the AI only orders them and says why. */
export const AiRecommendPanel: FC = () => {
    const t = useTranslations('ai.recommend')
    const tAi = useTranslations('pages.ai')
    const getWeaknessLabel = useAiWeaknessLabel()
    const recommend = useQuery(aiRecommendQueryOptions())
    const interpret = useInterpretAiRecommend()

    const renderFrontier = (view: AiRecommend) => {
        const { table, frontier, pattern_coverage } = view
        const coverage = { withFeatures: pattern_coverage.with_features, candidates: pattern_coverage.candidates }

        return (
            <section aria-label={t('frontierLabel')} className='flex flex-col gap-2'>
                {frontier === null ? null : (
                    <p className='text-xs leading-5'>
                        {t.rich('frontier', {
                            level: `${table.symbol}${frontier.level}`,
                            cleared: frontier.cleared,
                            charts: frontier.charts,
                            strong: (chunks) => <strong className='font-semibold'>{chunks}</strong>,
                        })}
                    </p>
                )}
                <ul aria-label={t('nearbyLabel')} className='flex flex-wrap gap-2 empty:hidden'>
                    {listNearbyLevels(view).map(({ key, level, clear_rate }) => (
                        <li key={key} className='flex flex-col border border-border px-2.5 py-1.5 text-2xs leading-4 tabular-nums'>
                            <span className='text-xs font-medium'>
                                {table.symbol}
                                {level}
                            </span>
                            <span className='text-muted-foreground'>{t('clearRate', { rate: Math.round(clear_rate * PERCENT_SCALE) })}</span>
                        </li>
                    ))}
                </ul>
                <p className='text-2xs leading-4 break-keep text-muted-foreground'>
                    {pattern_coverage.stale_features > 0
                        ? t('coverageStale', { ...coverage, stale: pattern_coverage.stale_features })
                        : t('coverage', coverage)}
                </p>
            </section>
        )
    }

    const renderContent = (view: AiRecommend) => {
        const { table, candidates, profile_keys = [], notice } = view
        const answer = interpret.data ?? view.ai
        const picks = (answer?.output.picks ?? []).flatMap(({ md5, reason }) =>
            candidates.filter((candidate) => candidate.md5 === md5).map((candidate) => ({ ...candidate, reason })),
        )

        return (
            <>
                {renderFrontier(view)}
                {profile_keys.length === 0 ? null : (
                    <p className='text-xs leading-5 break-keep'>{t('profileKeys', { keys: profile_keys.map(getWeaknessLabel).join(', ') })}</p>
                )}
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                {picks.length > 0 || candidates.length === 0 ? null : (
                    <AiChartCandidateList
                        label={t('candidatesLabel')}
                        symbol={table.symbol}
                        candidates={candidates.slice(0, MAX_CANDIDATES)}
                        renderExtra={({ kind, focus_keys = [] }) => (
                            <span className='flex flex-wrap items-center gap-1'>
                                <Badge variant='secondary'>{tAi(`recommendKind.${kind}`)}</Badge>
                                {focus_keys.map((key) => (
                                    <Badge key={key} variant='outline'>
                                        {t('focusKey', { name: getWeaknessLabel(key) })}
                                    </Badge>
                                ))}
                            </span>
                        )}
                    />
                )}
                <AiInterpretSection
                    label={t('aiLabel')}
                    meta={answer}
                    isPending={interpret.isPending}
                    error={interpret.error}
                    isBlocked={notice !== null}
                    onInterpret={() => interpret.mutate({ table: table.id })}>
                    {answer === null ? null : <p className='text-xs leading-5 break-keep'>{answer.output.summary}</p>}
                    {picks.length === 0 ? null : (
                        <AiChartCandidateList
                            label={t('picksLabel')}
                            symbol={table.symbol}
                            candidates={picks}
                            renderExtra={({ reason }) => <p className='text-xs leading-5 break-keep'>{reason}</p>}
                        />
                    )}
                </AiInterpretSection>
            </>
        )
    }

    return (
        <Section title={t('title')} contentClassName='gap-4 p-3.5'>
            <AiPanelStatus query={recommend} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            {recommend.data === undefined ? null : renderContent(recommend.data)}
        </Section>
    )
}
