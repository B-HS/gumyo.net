import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiProfileCell } from '@entities/rbms/ai-profile/ai-profile.schema'
import { AiDivergingBar } from '@features/rbms/ai/ai-diverging-bar'
import { formatAiRatio, MISSING_VALUE } from '@features/rbms/ai/format-ai-value'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { formatAiWeaknessValue } from '@shared/rbms/lib/ai-weakness-key'

export type AiHandBalanceProps = { hands: readonly AiProfileCell[]; lanes: readonly AiProfileCell[] }

const RESIDUAL_FULL_SCALE = 0.1
const MS_DECIMALS = 1

const formatMeanMs = ({ timing }: AiProfileCell) =>
    timing === null ? MISSING_VALUE : `${timing.mean_ms > 0 ? '+' : ''}${timing.mean_ms.toFixed(MS_DECIMALS)} ms`

/** The hands next to the lanes: EX against the level of the play, the BP rate and the mean timing. Lanes are those played after the options. */
export const AiHandBalance: FC<AiHandBalanceProps> = ({ hands, lanes }) => {
    const t = useTranslations('pages.ai.profile')
    const getWeaknessLabel = useAiWeaknessLabel()

    const renderRow = (cell: AiProfileCell) => (
        <li key={cell.key} className='grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-2 gap-y-0.5 xl:grid-cols-[9rem_8rem_minmax(0,1fr)]'>
            <span className='leading-4 font-medium break-keep'>{getWeaknessLabel(cell.key)}</span>
            <AiDivergingBar value={cell.value ?? 0} fullScale={RESIDUAL_FULL_SCALE} />
            <span className='col-span-2 text-2xs leading-4 text-muted-foreground xl:col-span-1'>
                {t('handRow', {
                    residual: formatAiWeaknessValue(cell.key, cell.unit, cell.value),
                    bp: formatAiRatio(cell.bp_rate),
                    timing: formatMeanMs(cell),
                })}
                {cell.evidence === 'insufficient' ? ` · ${t('sampleLevel.insufficient')}` : null}
            </span>
        </li>
    )

    return (
        <div className='grid gap-3 text-xs tabular-nums md:grid-cols-2'>
            <ul aria-label={t('handsLabel')} className='flex min-w-0 flex-col gap-1'>
                {hands.map(renderRow)}
            </ul>
            <ul aria-label={t('lanesLabel')} className='flex min-w-0 flex-col gap-1'>
                {lanes.map(renderRow)}
            </ul>
        </div>
    )
}
