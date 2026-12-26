import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiProfile, AiProfileCell } from '@entities/rbms/ai-profile/ai-profile.schema'
import { MISSING_VALUE } from '@features/rbms/ai/format-ai-value'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { formatAiWeaknessValue } from '@shared/rbms/lib/ai-weakness-key'
import { formatCount } from '@shared/ui/format-count'

export type AiBpContextListProps = {
    bpContexts: readonly AiProfileCell[]
    gaugeContexts: readonly AiProfileCell[]
    bpRuns: AiProfile['bp_runs']
    gauge: AiProfile['gauge']
}

/** The patterns that come more often right before a run of BAD and POOR and inside a gauge drop than elsewhere. */
export const AiBpContextList: FC<AiBpContextListProps> = ({ bpContexts, gaugeContexts, bpRuns, gauge }) => {
    const t = useTranslations('pages.ai')
    const getWeaknessLabel = useAiWeaknessLabel()
    const id = useId()

    const lists = [
        { key: 'bp', label: t('profile.bpContextLabel'), cells: bpContexts },
        { key: 'gauge', label: t('profile.gaugeContextLabel'), cells: gaugeContexts },
    ]

    return (
        <div className='flex flex-col gap-3'>
            <p className='text-2xs leading-4 break-keep text-muted-foreground tabular-nums'>
                {t('profile.bpRunsLine', { longest: bpRuns.longest_mean ?? MISSING_VALUE, recovery: bpRuns.recovery_median ?? MISSING_VALUE })} ·{' '}
                {t('profile.gaugeLine', {
                    drops: gauge.drops_per_play ?? MISSING_VALUE,
                    dropNps: gauge.drop_mean_nps ?? MISSING_VALUE,
                    overallNps: gauge.overall_mean_nps ?? MISSING_VALUE,
                })}
            </p>
            <div className='grid gap-3 md:grid-cols-2'>
                {lists.map(({ key, label, cells }) => (
                    <section key={key} aria-labelledby={`${id}-${key}`} className='flex min-w-0 flex-col gap-1'>
                        <h4 id={`${id}-${key}`} className='text-2xs leading-4 font-medium'>
                            {label}
                        </h4>
                        {cells.length === 0 ? (
                            <p className='text-2xs leading-4 text-muted-foreground'>{t('profile.contextEmpty')}</p>
                        ) : (
                            <ul className='flex flex-col gap-1 text-xs tabular-nums'>
                                {cells.map(({ key: cellKey, unit, value, notes, evidence }) => (
                                    <li key={cellKey} className='flex flex-wrap items-center gap-2'>
                                        <span className='min-w-28'>{getWeaknessLabel(cellKey)}</span>
                                        <span>{formatAiWeaknessValue(cellKey, unit, value)}</span>
                                        <span className='text-2xs text-muted-foreground'>
                                            {t('profile.contextNotes', { notes: formatCount(notes) })}
                                        </span>
                                        <Badge variant='outline'>{t(`evidence.${evidence}`)}</Badge>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                ))}
            </div>
        </div>
    )
}
