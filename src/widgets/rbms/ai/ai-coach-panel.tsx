'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { AI_GAUGE_LABEL } from '@entities/rbms/ai-play/ai-play-names.constant'
import { useInterpretAiCoach } from '@entities/rbms/ai-play/ai-play.query'
import { aiCoachQueryOptions } from '@entities/rbms/ai-play/ai-play.query-options'
import type { AiCoach } from '@entities/rbms/ai-play/ai-play.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiSegmentChart } from '@features/rbms/ai/ai-segment-chart'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { useAiPatternTagLabel, useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { MISSING_VALUE } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'

type AiCoachPanelProps = { scoreId: string }

type Analysis = NonNullable<AiCoach['analysis']>
type Answer = NonNullable<AiCoach['ai']>['output']

const MS_PER_SECOND = 1000
const SECOND_DECIMALS = 1
const GAUGE_MAX = 100
const NOTE_CLASS = 'text-2xs leading-4 break-keep text-muted-foreground'
const ROW_LIST_CLASS = 'flex flex-col gap-1 text-xs leading-5 break-keep tabular-nums'

const formatSeconds = (ms: number) => `${(ms / MS_PER_SECOND).toFixed(SECOND_DECIMALS)}s`

const formatSpan = ({ from_ms, to_ms }: { from_ms: number; to_ms: number }) => `${formatSeconds(from_ms)}~${formatSeconds(to_ms)}`

/** One own play by segments, then the advice of the AI for each of them. */
export const AiCoachPanel: FC<AiCoachPanelProps> = ({ scoreId }) => {
    const [selectedId, setSelectedId] = useState<string | null>(null)

    const t = useTranslations('ai.coach')
    const tAi = useTranslations('pages.ai')
    const getTagLabel = useAiPatternTagLabel()
    const getWeaknessLabel = useAiWeaknessLabel()
    const coach = useQuery(aiCoachQueryOptions(scoreId))
    const interpret = useInterpretAiCoach(scoreId)

    const joinTags = (tags: readonly { tag: string }[], separator: string) => tags.map(({ tag }) => getTagLabel(tag)).join(separator)

    const renderPlay = ({ play, analysis }: AiCoach) => (
        <section aria-label={t('playLabel')} className='flex flex-col gap-1 tabular-nums'>
            <p className='text-xs leading-5 font-medium wrap-anywhere'>{play.chart.title || play.chart.sha256}</p>
            <p className='flex flex-wrap items-center gap-x-1.5 text-2xs leading-4 text-muted-foreground'>
                <LampLabel lamp={play.lamp} assistGrade={play.assist_grade} />
                <span>
                    · EX {formatCount(play.ex_score)}/{formatCount(play.max_ex_score)} · BP {formatCount(play.minbp)} · {play.random} ·
                </span>
                <EpochTime value={play.played_at} />
                {analysis === null ? null : <span>· {tAi(`runEnd.${analysis.run_end}`)}</span>}
            </p>
        </section>
    )

    const renderSelected = (segment: Analysis['segments'][number], answer: Answer | null) => {
        const { id, bp, combo_breaks, fast, slow, ex_ratio, peak_nps, top_tags } = segment
        const advice = answer?.segments.find(({ segment_id }) => segment_id === id)

        return (
            <section aria-label={t('selectedLabel')} className='flex flex-col gap-1 border border-border p-3 text-xs leading-5 tabular-nums'>
                <p className='font-medium'>
                    {id} ({formatSpan(segment)})
                </p>
                <p>
                    {t('selectedStats', {
                        bp: formatCount(bp),
                        comboBreaks: formatCount(combo_breaks),
                        fast: formatCount(fast),
                        slow: formatCount(slow),
                        exRatio: formatAiRatio(ex_ratio),
                    })}
                </p>
                {peak_nps === undefined ? null : <p>{t('selectedPeakNps', { nps: peak_nps })}</p>}
                {top_tags.length === 0 ? null : <p className='text-muted-foreground'>{joinTags(top_tags, ' · ')}</p>}
                {advice ? (
                    <p className='break-keep'>
                        {advice.diagnosis} {advice.advice}
                    </p>
                ) : null}
            </section>
        )
    }

    const renderBpRun = (run: NonNullable<Analysis['bp_runs']>[number]) => (
        <li key={`${run.from_ms}-${run.to_ms}`}>
            {t('bpRunRow', {
                from: formatSeconds(run.from_ms),
                to: formatSeconds(run.to_ms),
                length: run.length,
                nps: run.start_nps,
                recovery: run.recovery_notes ?? MISSING_VALUE,
            })}
            {run.preceding_tags.length === 0 ? null : ` · ${t('precedingTags', { tags: joinTags(run.preceding_tags, ', ') })}`}
        </li>
    )

    const renderDropContext = (context: NonNullable<Analysis['drop_contexts']>[number]) => (
        <li key={`${context.from_ms}-${context.to_ms}`}>
            {t('dropContextRow', {
                from: formatSeconds(context.from_ms),
                to: formatSeconds(context.to_ms),
                bp: context.bp,
                nps: context.mean_nps,
            })}
            {context.top_tags.length === 0 ? null : ` · ${joinTags(context.top_tags, ', ')}`}
        </li>
    )

    const renderAnalysis = (analysis: Analysis, answer: Answer | null) => {
        const { segments, problem_segments, drops, gauge, bp_runs = [], drop_contexts = [], profile_keys = [] } = analysis
        const selected = segments.find(({ id }) => id === selectedId)

        return (
            <>
                <AiSegmentChart
                    segments={segments.map(({ id, bp, gauge: gaugeValue, from_ms, to_ms }) => ({
                        id,
                        bp,
                        gauge: gaugeValue,
                        isProblem: problem_segments.includes(id),
                        hasBpRun: bp_runs.some((run) => run.from_ms >= from_ms && run.from_ms < to_ms),
                    }))}
                    gaugeMax={GAUGE_MAX}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                />
                <div className='flex flex-col gap-1'>
                    <p className={NOTE_CLASS}>{t('chartHint')}</p>
                    {bp_runs.length === 0 ? null : <p className={NOTE_CLASS}>{t('bpRunHint')}</p>}
                </div>
                {selected ? renderSelected(selected, answer) : null}
                {drops.length === 0 ? null : (
                    <p className='text-xs leading-5 tabular-nums'>
                        {t('drops', { drops: drops.map((drop) => `${formatSpan(drop)} −${drop.drop}`).join(' · ') })}
                    </p>
                )}
                {bp_runs.length === 0 ? null : (
                    <ul aria-label={t('bpRunsLabel')} className={ROW_LIST_CLASS}>
                        {bp_runs.map(renderBpRun)}
                    </ul>
                )}
                {drop_contexts.length === 0 ? null : (
                    <ul aria-label={t('dropContextsLabel')} className={ROW_LIST_CLASS}>
                        {drop_contexts.map(renderDropContext)}
                    </ul>
                )}
                {profile_keys.length === 0 ? null : (
                    <p className='text-xs leading-5 break-keep'>{t('profileKeys', { keys: profile_keys.map(getWeaknessLabel).join(', ') })}</p>
                )}
                <ul
                    aria-label={t('otherGaugesLabel')}
                    className='flex flex-wrap gap-x-3 gap-y-1 text-2xs leading-4 text-muted-foreground empty:hidden'>
                    {gauge.curves.map(({ gauge: name, outcome }) => (
                        <li key={name}>
                            {AI_GAUGE_LABEL[name]} {tAi(`gaugeOutcome.${outcome}`)}
                        </li>
                    ))}
                </ul>
            </>
        )
    }

    const renderAnswer = ({ summary, segments, next_try }: Answer) => (
        <>
            <p className='text-xs leading-5 font-medium break-keep'>{summary}</p>
            <ul aria-label={t('diagnosisLabel')} className={`${ROW_LIST_CLASS} empty:hidden`}>
                {segments.map(({ segment_id, diagnosis, advice }) => (
                    <li key={segment_id}>
                        <button
                            type='button'
                            className='cursor-pointer font-medium underline-offset-2 hover:underline'
                            onClick={() => setSelectedId(segment_id)}>
                            {segment_id}
                        </button>
                        : {diagnosis} {advice}
                    </li>
                ))}
            </ul>
            {next_try ? <p className='text-xs leading-5 break-keep'>{t('nextTry', { text: next_try })}</p> : null}
        </>
    )

    const renderContent = (view: AiCoach) => {
        const { analysis, notice } = view
        const answer = interpret.data ?? view.ai

        return (
            <>
                {renderPlay(view)}
                {analysis === null ? null : renderAnalysis(analysis, answer?.output ?? null)}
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
            <AiPanelStatus query={coach} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            {coach.data === undefined ? null : renderContent(coach.data)}
        </Section>
    )
}
