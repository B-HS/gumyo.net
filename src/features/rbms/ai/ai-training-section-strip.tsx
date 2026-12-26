import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { AiTrainingChartDetail, AiTrainingPatternKind } from '@entities/rbms/ai-training/ai-training.schema'
import { toPercent } from '@shared/lib/math'
import { useAiTrainingFocusLabel } from '@shared/rbms/hooks/use-ai-weakness-label'

export type AiTrainingSectionStripProps = { sections: AiTrainingChartDetail['sections'] }

const MS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60
const NPS_DECIMALS = 1
const SECOND_DIGITS = 2
const MIN_BAR_PERCENT = 4

const KIND_CLASS = {
    stream: 'border-chart-1 bg-chart-1/40',
    chord_stream: 'border-chart-1 bg-chart-1/40',
    burst: 'border-chart-1 bg-chart-1/40',
    trill: 'border-chart-2 bg-chart-2/40',
    stair: 'border-chart-2 bg-chart-2/40',
    jack: 'border-chart-3 bg-chart-3/40',
    chord_jack: 'border-chart-3 bg-chart-3/40',
    scratch_solo: 'border-chart-4 bg-chart-4/40',
    scratch_mixed: 'border-chart-4 bg-chart-4/40',
    scratch_run: 'border-chart-4 bg-chart-4/40',
    ln_hold: 'border-chart-5 bg-chart-5/40',
    ln_release: 'border-chart-5 bg-chart-5/40',
    rest: 'border-border bg-muted',
} as const satisfies Record<AiTrainingPatternKind, string>

const formatClock = (ms: number) => {
    const seconds = Math.floor(ms / MS_PER_SECOND)
    return `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(SECOND_DIGITS, '0')}`
}

/** The sections as a band, as wide as they last and as high as their notes per second, with the target as a dashed line. The list below has every number. */
export const AiTrainingSectionStrip: FC<AiTrainingSectionStripProps> = ({ sections }) => {
    const t = useTranslations('pages.ai.training')
    const getFocusLabel = useAiTrainingFocusLabel()
    const maxNps = Math.max(1, ...sections.flatMap(({ target_nps, actual_nps }) => [target_nps, actual_nps]))

    return (
        <div className='flex min-w-0 flex-col gap-3'>
            <ol aria-hidden='true' className='flex h-24 w-full items-end gap-px'>
                {sections.map(({ index, from_ms, to_ms, kind, actual_nps, target_nps }) => (
                    <li key={index} style={{ flexGrow: to_ms - from_ms }} className='relative flex h-full min-w-0 basis-0 items-end'>
                        <span
                            className={cn('flex w-full items-end justify-center border-b-2 text-2xs tabular-nums', KIND_CLASS[kind])}
                            style={{ height: `${Math.max(MIN_BAR_PERCENT, toPercent(actual_nps, maxNps))}%` }}>
                            {index + 1}
                        </span>
                        <span
                            className='absolute inset-x-0 border-t border-dashed border-foreground/70'
                            style={{ bottom: `${toPercent(target_nps, maxNps)}%` }}
                        />
                    </li>
                ))}
            </ol>
            <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t('strip.hint')}</p>
            <ul aria-label={t('strip.listLabel')} className='flex flex-col divide-y divide-border border border-border'>
                {sections.map(({ index, focus_key, kind, lane_hint, from_ms, to_ms, target_nps, actual_nps, actual_rps, intent }) => (
                    <li key={index} className='flex flex-col gap-0.5 px-3 py-2 text-xs'>
                        <p className='flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums'>
                            <span aria-hidden='true' className={cn('size-2.5 shrink-0 border-b-2', KIND_CLASS[kind])} />
                            <span className='font-medium'>{index + 1}</span>
                            <span className='font-medium break-keep'>{getFocusLabel(focus_key)}</span>
                            <span className='text-2xs text-muted-foreground'>
                                {[
                                    t(`kind.${kind}`),
                                    t(`laneHint.${lane_hint}`),
                                    `${formatClock(from_ms)}–${formatClock(to_ms)}`,
                                    t('strip.nps', { target: target_nps.toFixed(NPS_DECIMALS), actual: actual_nps.toFixed(NPS_DECIMALS) }),
                                    ...(actual_rps === null ? [] : [t('strip.rps', { rps: actual_rps.toFixed(NPS_DECIMALS) })]),
                                ].join(' · ')}
                            </span>
                        </p>
                        {intent ? <p className='text-2xs leading-4 break-keep text-muted-foreground'>{intent}</p> : null}
                    </li>
                ))}
            </ul>
        </div>
    )
}
