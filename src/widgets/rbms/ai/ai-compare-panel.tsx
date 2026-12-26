'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { useAiCompare, useInterpretAiCompare } from '@entities/rbms/ai-play/ai-play.query'
import { aiCompareQueryOptions } from '@entities/rbms/ai-play/ai-play.query-options'
import type { AiCompare, AiCompareTarget } from '@entities/rbms/ai-play/ai-play.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiCompareTotalsTable } from '@features/rbms/ai/ai-compare-totals-table'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { formatSignedCount } from '@features/rbms/ai/format-ai-value'
import { useAiPatternTagLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { formatCount } from '@shared/ui/format-count'
import { OptionSelect } from '@shared/ui/option-select'
import { Section } from '@shared/ui/section'

export type AiComparePanelProps = { scoreId: string }

const BEST_VALUE = 'best'
const BEST_TARGET = { against: 'best' } as const satisfies AiCompareTarget
const RIVAL_PREFIX = 'rival:'
const NOTE_CLASS = 'text-2xs leading-4 break-keep text-muted-foreground'

const parseTarget = (value: string): AiCompareTarget =>
    value.startsWith(RIVAL_PREFIX) ? { against: 'rival', rival: value.slice(RIVAL_PREFIX.length) } : BEST_TARGET

/**
 * One own play next to the best other play of the chart or that of a rival. Segments are compared only when both plays were analysed
 * and the rival shares them. Otherwise the public judgement totals stand side by side.
 * When the comparison with a rival fails, the choices stay as the first comparison gave them.
 */
export const AiComparePanel: FC<AiComparePanelProps> = ({ scoreId }) => {
    const [targetValue, setTargetValue] = useState(BEST_VALUE)

    const t = useTranslations('ai.compare')
    const tAi = useTranslations('pages.ai')
    const getTagLabel = useAiPatternTagLabel()
    const target = parseTarget(targetValue)
    const compare = useAiCompare(scoreId, target)
    const { data: bestCompare } = useQuery({ ...aiCompareQueryOptions(scoreId, BEST_TARGET), enabled: false })
    const interpret = useInterpretAiCompare(scoreId)
    const isSwitching = compare.isPlaceholderData

    const targetOptions = [
        { value: BEST_VALUE, label: t('bestOption') },
        ...(compare.data?.rivals ?? bestCompare?.rivals ?? []).map(({ login_id, name, allows_segments }) => ({
            value: `${RIVAL_PREFIX}${login_id}`,
            label: t(allows_segments ? 'rivalWithSegments' : 'rivalTotalsOnly', { name }),
        })),
    ]

    const renderSegment = ({ key, id, ex_diff, bp_diff, cumulative_ex_diff, peak_nps, mean_err_ms, top_tags }: AiCompare['segments'][number]) => (
        <li key={key}>
            {[
                t('segmentLine', {
                    id,
                    ex: formatSignedCount(ex_diff),
                    bp: formatSignedCount(bp_diff),
                    cumulative: formatSignedCount(cumulative_ex_diff),
                }),
                ...(peak_nps === undefined ? [] : [t('segmentPeakNps', { nps: peak_nps })]),
                ...(typeof mean_err_ms === 'number' ? [t('segmentMeanError', { ms: formatSignedCount(mean_err_ms) })] : []),
                ...(top_tags.length === 0 ? [] : [top_tags.map(({ tag }) => getTagLabel(tag)).join(', ')]),
            ].join(' · ')}
        </li>
    )

    const renderAnswer = ({ summary, gaps, takeaway }: NonNullable<AiCompare['ai']>['output']) => (
        <>
            <p className='text-xs leading-5 font-medium break-keep'>{summary}</p>
            <ul aria-label={t('gapsLabel')} className='flex flex-col gap-1 text-xs leading-5 break-keep empty:hidden'>
                {gaps.map(({ segment_id, explanation }) => (
                    <li key={segment_id}>
                        <span className='font-medium'>{segment_id}</span>: {explanation}
                    </li>
                ))}
            </ul>
            {takeaway ? <p className='text-xs leading-5 break-keep'>{takeaway}</p> : null}
        </>
    )

    const renderSummary = ({ base, target: other, segments }: AiCompare, isPartial: boolean) => {
        if (other === null) return null
        const diff = isPartial ? segments.reduce((sum, { ex_diff }) => sum + (ex_diff ?? 0), 0) : base.ex_score - other.ex_score

        return (
            <p className='text-xs leading-5 break-keep tabular-nums'>
                {t(isPartial ? 'summaryPartial' : 'summary', {
                    baseEx: formatCount(base.ex_score),
                    who: other.who === 'rival' ? other.login_id : t('self'),
                    targetEx: formatCount(other.ex_score),
                    diff: formatSignedCount(diff),
                })}
            </p>
        )
    }

    const renderContent = (view: AiCompare) => {
        const { mode, reason, segments, gap_segments, totals, notice } = view
        const answer = interpret.data ?? view.ai
        const hasSegments = mode === 'segments'
        const unreachedCount = segments.filter(({ ex_diff }) => ex_diff === null).length
        const isPartial = hasSegments && unreachedCount > 0

        return (
            <>
                {reason === null ? null : (
                    <p role='status' className={NOTE_CLASS}>
                        {tAi(`compareReason.${reason}`)}
                    </p>
                )}
                {renderSummary(view, isPartial)}
                {isPartial ? (
                    <p role='status' className={NOTE_CLASS}>
                        {t('partialNote', { count: unreachedCount })}
                    </p>
                ) : null}
                {hasSegments ? (
                    <ol aria-label={t('segmentsLabel')} className='flex flex-col gap-1 text-xs leading-5 tabular-nums empty:hidden'>
                        {segments.filter(({ id }) => gap_segments.includes(id)).map(renderSegment)}
                    </ol>
                ) : null}
                {mode === 'totals' && totals !== null ? <AiCompareTotalsTable totals={totals} /> : null}
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                {hasSegments ? (
                    <AiInterpretSection
                        label={t('aiLabel')}
                        meta={answer}
                        isPending={interpret.isPending}
                        error={interpret.error}
                        isBlocked={gap_segments.length === 0}
                        onInterpret={() => interpret.mutate(target)}>
                        {answer === null ? null : renderAnswer(answer.output)}
                    </AiInterpretSection>
                ) : null}
            </>
        )
    }

    return (
        <Section
            title={t('title')}
            end={
                <OptionSelect
                    variant='bar'
                    aria-label={t('targetLabel')}
                    className='w-48 max-w-48 border-s border-e-0'
                    options={targetOptions}
                    value={targetValue}
                    onValueChange={(value) => {
                        setTargetValue(value)
                        interpret.reset()
                    }}
                />
            }
            contentClassName='gap-4 p-3.5'>
            <AiPanelStatus
                query={isSwitching ? { ...compare, isPending: true } : compare}
                loadingLabel={isSwitching ? t('switching') : t('loading')}
                errorTitle={t('loadError')}
            />
            {compare.data === undefined || isSwitching ? null : renderContent(compare.data)}
        </Section>
    )
}
