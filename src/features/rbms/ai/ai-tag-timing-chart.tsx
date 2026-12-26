import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiEvidenceGrade } from '@entities/rbms/ai/ai.schema'
import { AiDivergingBar } from '@features/rbms/ai/ai-diverging-bar'
import { clamp } from '@shared/lib/math'

export type AiTagTimingRow = { key: string; label: string; deviationMs: number; sdMs: number; fastShare: number; evidence?: AiEvidenceGrade }
export type AiTagTimingChartProps = { label: string; rows: readonly AiTagTimingRow[] }

const HALF_PERCENT = 50
const PERCENT_SCALE = 100
const MIN_SCALE_MS = 5
const MS_DECIMALS = 1

const formatSignedMs = (ms: number) => `${ms > 0 ? '+' : ''}${ms.toFixed(MS_DECIMALS)} ms`

/** Mean error of each pattern, SLOW to the left and FAST to the right, with its spread as a line. */
export const AiTagTimingChart: FC<AiTagTimingChartProps> = ({ label, rows }) => {
    const t = useTranslations('pages.ai')
    const fullScale = Math.max(MIN_SCALE_MS, ...rows.map(({ deviationMs, sdMs }) => Math.abs(deviationMs) + sdMs))
    const getPosition = (ms: number) => HALF_PERCENT + clamp(ms / fullScale, -1, 1) * HALF_PERCENT

    return (
        <div className='flex min-w-0 flex-col gap-1'>
            <p aria-hidden='true' className='flex justify-between text-2xs sm:ms-34 sm:me-74'>
                <span className='text-timing-slow'>SLOW</span>
                <span className='text-timing-fast'>FAST</span>
            </p>
            <ul aria-label={label} className='flex flex-col gap-2 text-xs tabular-nums sm:gap-1'>
                {rows.map(({ key, label: name, deviationMs, sdMs, fastShare, evidence }) => (
                    <li key={key} className='grid items-center gap-x-2 gap-y-1 sm:grid-cols-[8rem_minmax(0,1fr)_18rem]'>
                        <span title={name} className='truncate leading-normal'>
                            {name}
                        </span>
                        <AiDivergingBar
                            value={deviationMs}
                            fullScale={fullScale}
                            negativeClassName='bg-timing-slow my-0.5'
                            positiveClassName='bg-timing-fast my-0.5'
                            className='h-3'>
                            <span
                                className='absolute top-1/2 h-px bg-muted-foreground'
                                style={{
                                    left: `${getPosition(deviationMs - sdMs)}%`,
                                    width: `${getPosition(deviationMs + sdMs) - getPosition(deviationMs - sdMs)}%`,
                                }}
                            />
                        </AiDivergingBar>
                        <span className='flex flex-wrap items-center gap-1'>
                            {t('profile.timingRow', {
                                deviation: formatSignedMs(deviationMs),
                                sd: sdMs.toFixed(MS_DECIMALS),
                                fast: Math.round(fastShare * PERCENT_SCALE),
                            })}
                            {evidence ? <Badge variant='outline'>{t(`evidence.${evidence}`)}</Badge> : null}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    )
}
