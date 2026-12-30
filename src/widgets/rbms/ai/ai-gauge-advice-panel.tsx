'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { useInterpretAiGaugeAdvice } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.query'
import { aiGaugeAdviceQueryOptions } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.query-options'
import type { AiGaugeAdvice } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.schema'
import { AI_GAUGE_LABEL, AI_OPTION_LABEL } from '@entities/rbms/ai-play/ai-play-names.constant'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { useAiPatternTagLabel, useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { formatAiWeaknessValue } from '@shared/rbms/lib/ai-weakness-key'
import { MISSING_VALUE } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'

const LIST_CLASS = 'flex flex-col gap-1 text-xs leading-5 break-keep tabular-nums'
const PERCENT_SCALE = 100
const RESIDUAL_DECIMALS = 1

/** Which other gauge would have cleared the failed plays and how each lane option went, then the advice of the AI. */
export const AiGaugeAdvicePanel: FC = () => {
    const t = useTranslations('ai.gaugeAdvice')
    const tAi = useTranslations('pages.ai')
    const getTagLabel = useAiPatternTagLabel()
    const getWeaknessLabel = useAiWeaknessLabel()
    const advice = useQuery(aiGaugeAdviceQueryOptions())
    const interpret = useInterpretAiGaugeAdvice()

    const renderRescue = ({ key, level, played, failed, rescued_by }: AiGaugeAdvice['rescues'][number]) => (
        <li key={key}>
            {t('rescueRow', { level, gauge: AI_GAUGE_LABEL[played], failed })}
            {rescued_by.length === 0
                ? null
                : ` → ${rescued_by.map(({ gauge, plays }) => t('rescuedBy', { gauge: AI_GAUGE_LABEL[gauge], plays })).join(', ')}`}
        </li>
    )

    const renderOption = ({ key, option, plays, ex_ratio, tags }: AiGaugeAdvice['options'][number]) => (
        <li key={key}>
            {t('optionRow', { option: AI_OPTION_LABEL[option], plays, exRatio: formatAiRatio(ex_ratio) })}
            {tags.length === 0
                ? null
                : ` · ${tags.map(({ tag, residual }) => `${getTagLabel(tag)} ${(residual * PERCENT_SCALE).toFixed(RESIDUAL_DECIMALS)}%p`).join(', ')}`}
        </li>
    )

    const renderDropContexts = ({ drop_mean_nps, overall_mean_nps, tags }: NonNullable<AiGaugeAdvice['drop_contexts']>) =>
        tags.length === 0 && drop_mean_nps === null ? null : (
            <section aria-label={t('dropContextsLabel')} className='flex flex-col gap-1 tabular-nums'>
                <p className='text-xs leading-5 break-keep'>
                    {t('dropNps', { drop: drop_mean_nps ?? MISSING_VALUE, overall: overall_mean_nps ?? MISSING_VALUE })}
                </p>
                <ul className='flex flex-wrap gap-x-3 gap-y-1 text-2xs leading-4 text-muted-foreground empty:hidden'>
                    {tags.map(({ key, lift, evidence }) => (
                        <li key={key} className='flex items-center gap-1'>
                            {getWeaknessLabel(key)} {formatAiWeaknessValue(key, 'ratio', lift)}
                            <Badge variant='outline'>{tAi(`evidence.${evidence}`)}</Badge>
                        </li>
                    ))}
                </ul>
            </section>
        )

    const renderAnswer = ({ summary, gauge_advice, option_advice }: NonNullable<AiGaugeAdvice['ai']>['output']) => {
        const items = [
            ...gauge_advice.map(({ gauge, reasoning }) => ({ key: `gauge-${gauge}`, name: AI_GAUGE_LABEL[gauge], reasoning })),
            ...option_advice.map(({ option, reasoning }) => ({ key: `option-${option}`, name: AI_OPTION_LABEL[option], reasoning })),
        ]

        return (
            <>
                <p className='text-xs leading-5 font-medium break-keep'>{summary}</p>
                <ul aria-label={t('adviceLabel')} className={LIST_CLASS}>
                    {items.map(({ key, name, reasoning }) => (
                        <li key={key}>
                            <span className='font-medium'>{name}</span>: {reasoning}
                        </li>
                    ))}
                </ul>
            </>
        )
    }

    const renderContent = (view: AiGaugeAdvice) => {
        const { plays, gauges, rescues, options, score_rows, drop_contexts, notice } = view
        const answer = interpret.data ?? view.ai

        return (
            <>
                <p className='text-2xs leading-4 break-keep text-muted-foreground'>
                    {t('intro', { analyzed: plays.analyzed, unknown: plays.unknown_runs })}
                </p>
                {gauges.length === 0 ? null : (
                    <ul aria-label={t('playedLabel')} className='flex flex-wrap gap-x-3 gap-y-1 text-xs leading-5 tabular-nums'>
                        {gauges.map(({ key, gauge, cleared, plays: played }) => (
                            <li key={key}>
                                {t('playedRow', { gauge: AI_GAUGE_LABEL[gauge], cleared: formatCount(cleared), plays: formatCount(played) })}
                            </li>
                        ))}
                    </ul>
                )}
                {rescues.length === 0 ? null : (
                    <ul aria-label={t('rescuesLabel')} className={LIST_CLASS}>
                        {rescues.map(renderRescue)}
                    </ul>
                )}
                {options.length === 0 ? null : (
                    <ul aria-label={t('optionsLabel')} className={LIST_CLASS}>
                        {options.map(renderOption)}
                    </ul>
                )}
                {score_rows.length === 0 ? null : (
                    <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>
                        {t('scoreRows', {
                            rows: score_rows
                                .map(({ gauge, cleared, plays: played }) => `${AI_GAUGE_LABEL[gauge]} ${formatCount(cleared)}/${formatCount(played)}`)
                                .join(' · '),
                        })}
                    </p>
                )}
                {drop_contexts ? renderDropContexts(drop_contexts) : null}
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                <AiInterpretSection
                    label={t('aiLabel')}
                    meta={answer}
                    isPending={interpret.isPending}
                    error={interpret.error}
                    isBlocked={notice !== null}
                    onInterpret={() => interpret.mutate({})}>
                    {answer === null ? null : renderAnswer(answer.output)}
                </AiInterpretSection>
            </>
        )
    }

    return (
        <Section title={t('title')} contentClassName='gap-4 p-3.5'>
            <AiPanelStatus query={advice} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            {advice.data === undefined ? null : renderContent(advice.data)}
        </Section>
    )
}
