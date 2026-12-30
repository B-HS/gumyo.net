'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { useInterpretAiJudgeHabit } from '@entities/rbms/ai-judge-habit/ai-judge-habit.query'
import { aiJudgeHabitQueryOptions } from '@entities/rbms/ai-judge-habit/ai-judge-habit.query-options'
import type { AiJudgeHabit } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import type { AiEvidenceGrade } from '@entities/rbms/ai/ai.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiInsightList } from '@features/rbms/ai/ai-insight-list'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiSubsection } from '@features/rbms/ai/ai-subsection'
import { AiTagTimingChart } from '@features/rbms/ai/ai-tag-timing-chart'
import { formatAiMs, formatAiRatio, formatSignedCount } from '@features/rbms/ai/format-ai-value'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { MISSING_VALUE } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'

const FAST_SLOW_LABEL = 'FAST·SLOW'
const LEAD_CLASS = 'flex flex-wrap items-center gap-2 text-xs leading-5'
const NOTE_CLASS = 'text-2xs leading-4 break-keep text-muted-foreground'
const NOTE_LIST_CLASS = 'flex flex-wrap gap-x-3 gap-y-1 text-2xs leading-4 text-muted-foreground'

type GreenNumber = { green: number; lane_ms: number; is_estimated?: boolean }

/** How early or late the player hits, by judgement, lane, pattern and hand, and what that says about JUDGE OFFSET and the green number. */
export const AiJudgeHabitPanel: FC = () => {
    const t = useTranslations('ai.judgeHabit')
    const tAi = useTranslations('pages.ai')
    const getWeaknessLabel = useAiWeaknessLabel()
    const habit = useQuery(aiJudgeHabitQueryOptions())
    const interpret = useInterpretAiJudgeHabit()

    const renderEvidence = (grade: AiEvidenceGrade) => <Badge variant='outline'>{tAi(`evidence.${grade}`)}</Badge>

    const formatGreen = (value: GreenNumber | null) =>
        value === null ? MISSING_VALUE : t(value.is_estimated ? 'greenEstimated' : 'green', { green: value.green, laneMs: value.lane_ms })

    const renderFastSlow = ({ fast, slow, fast_share, grade, by_grade }: AiJudgeHabit['fast_slow']) => (
        <section aria-label={FAST_SLOW_LABEL} className='flex flex-col gap-1 tabular-nums'>
            <p className={LEAD_CLASS}>
                {t('fastShare', { fast: formatCount(fast), slow: formatCount(slow), share: formatAiRatio(fast_share, 0) })}
                {renderEvidence(grade)}
            </p>
            <ul className={NOTE_LIST_CLASS}>
                {by_grade.map((row) => (
                    <li key={row.grade}>{t('gradeRow', { grade: row.grade.toUpperCase(), early: row.early, late: row.late })}</li>
                ))}
            </ul>
        </section>
    )

    const renderOffset = ({ mean_offset_ms, grade, direction, suggested_shift_ms, plays, auto_adjust_plays }: AiJudgeHabit['offset']) => {
        const directionLabel = tAi(`offsetDirection.${direction}`)

        return (
            <section aria-label={t('offsetLabel')} className='flex flex-col gap-1 tabular-nums'>
                <p className={LEAD_CLASS}>
                    {t('meanOffset', { mean: formatAiMs(mean_offset_ms) })}
                    {renderEvidence(grade)}
                </p>
                <p className='text-xs leading-5 break-keep'>
                    {suggested_shift_ms === null
                        ? t('offsetSuggestion', { direction: directionLabel })
                        : t('offsetSuggestionShifted', { direction: directionLabel, shift: formatSignedCount(suggested_shift_ms) })}
                </p>
                <p className={NOTE_CLASS}>{t('offsetCounts', { plays, autoAdjustPlays: auto_adjust_plays })}</p>
            </section>
        )
    }

    const renderTrace = (
        { mean_ms, ci_low_ms, ci_high_ms, grade, lanes }: AiJudgeHabit['trace_timing'],
        source: AiJudgeHabit['offset']['source'],
    ) => (
        <section aria-label={t('traceLabel')} className='flex flex-col gap-1 tabular-nums'>
            <p className={LEAD_CLASS}>
                {ci_low_ms === null || ci_high_ms === null
                    ? t('traceMean', { mean: formatAiMs(mean_ms) })
                    : t('traceMeanInterval', { mean: formatAiMs(mean_ms), low: ci_low_ms, high: ci_high_ms })}
                {renderEvidence(grade)}
            </p>
            {lanes.length === 0 ? null : (
                <ul aria-label={t('lanesLabel')} className={NOTE_LIST_CLASS}>
                    {lanes.map(({ key, lane, mean_ms: laneMs, deviation_ms }) => (
                        <li key={key}>{t('laneRow', { lane, mean: laneMs, deviation: formatSignedCount(deviation_ms) })}</li>
                    ))}
                </ul>
            )}
            <p className={NOTE_CLASS}>{t(source === 'trace' ? 'offsetFromTrace' : 'offsetFromScores')}</p>
        </section>
    )

    const renderGreen = ({ latest, median, constant_plays, buckets }: AiJudgeHabit['green']) => (
        <section aria-label={t('greenLabel')} className='flex flex-col gap-1 tabular-nums'>
            <p className='text-xs leading-5 break-keep'>
                {t('greenSummary', { latest: formatGreen(latest), median: formatGreen(median), constantPlays: constant_plays })}
            </p>
            {buckets.length === 0 ? null : (
                <ul aria-label={t('bucketsLabel')} className={NOTE_LIST_CLASS}>
                    {buckets.map(({ key, from, plays, fast_share }) => (
                        <li key={key}>{t('bucketRow', { from: formatGreen(from), plays, share: formatAiRatio(fast_share, 0) })}</li>
                    ))}
                </ul>
            )}
        </section>
    )

    const renderAnswer = ({
        summary,
        offset_direction,
        offset_reasoning,
        green_direction,
        green_reasoning,
        notes,
    }: NonNullable<AiJudgeHabit['ai']>['output']) => (
        <>
            <p className='text-xs leading-5 font-medium break-keep'>{summary}</p>
            <p className='text-xs leading-5 break-keep'>
                {t('aiOffset', { direction: tAi(`offsetDirection.${offset_direction}`), reasoning: offset_reasoning })}
            </p>
            <p className='text-xs leading-5 break-keep'>
                {t('aiGreen', { direction: tAi(`greenDirection.${green_direction}`), reasoning: green_reasoning })}
            </p>
            <AiInsightList label={t('notesLabel')} insights={notes} />
        </>
    )

    const renderContent = (view: AiJudgeHabit) => {
        const { plays, fast_slow, offset, trace_timing, tag_timing = [], hand_timing = [], avgjudge, green, notice } = view
        const answer = interpret.data ?? view.ai
        const tagRows = tag_timing.map(({ key, tag, deviation_ms, sd_ms, fast_share }) => ({
            key,
            label: getWeaknessLabel(`tag:${tag}`),
            deviationMs: deviation_ms ?? 0,
            sdMs: sd_ms,
            fastShare: fast_share,
        }))
        const handRows = hand_timing.map(({ key, hand, mean_ms, sd_ms, fast_share }) => ({
            key,
            label: getWeaknessLabel(`hand:${hand}`),
            deviationMs: mean_ms,
            sdMs: sd_ms,
            fastShare: fast_share,
        }))

        return (
            <>
                <p className='text-2xs leading-4 text-muted-foreground'>{t('intro', { plays, tracePlays: trace_timing.plays })}</p>
                {renderFastSlow(fast_slow)}
                {renderOffset(offset)}
                {renderTrace(trace_timing, offset.source)}
                {tagRows.length === 0 ? null : (
                    <AiSubsection title={t('tagTimingLabel')} hint={t('tagTimingNote')}>
                        <AiTagTimingChart label={t('tagTimingLabel')} rows={tagRows} />
                    </AiSubsection>
                )}
                {handRows.length === 0 ? null : (
                    <AiSubsection title={t('handTimingLabel')}>
                        <AiTagTimingChart label={t('handTimingLabel')} rows={handRows} />
                    </AiSubsection>
                )}
                <section aria-label={t('avgjudgeLabel')} className={`${LEAD_CLASS} tabular-nums`}>
                    {t('avgjudge', { older: avgjudge.older_ms ?? MISSING_VALUE, newer: avgjudge.newer_ms ?? MISSING_VALUE })}
                    {renderEvidence(avgjudge.grade)}
                </section>
                {renderGreen(green)}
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
            <AiPanelStatus query={habit} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            {habit.data === undefined ? null : renderContent(habit.data)}
        </Section>
    )
}
