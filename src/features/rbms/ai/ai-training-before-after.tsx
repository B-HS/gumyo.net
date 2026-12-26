import { TrendingDown, TrendingUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiTrainingBeforeAfter as AiTrainingBeforeAfterItem } from '@entities/rbms/ai-training/ai-training.schema'
import { AI_EVIDENCE_GRADES } from '@entities/rbms/ai/ai.schema'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { formatAiWeaknessDelta, formatAiWeaknessValue } from '@shared/rbms/lib/ai-weakness-key'
import { formatCount } from '@shared/ui/format-count'

export type AiTrainingBeforeAfterProps = { items: readonly AiTrainingBeforeAfterItem[] }

/** Each trained weakness when the chart was made and over the plays since. One with too few plays since says so instead of a value. */
export const AiTrainingBeforeAfter: FC<AiTrainingBeforeAfterProps> = ({ items }) => {
    const t = useTranslations('pages.ai')
    const getWeaknessLabel = useAiWeaknessLabel()

    const renderItem = ({ focus_key, unit, before, after, delta }: AiTrainingBeforeAfterItem) => {
        const evidence = AI_EVIDENCE_GRADES.find((grade) => grade === after?.evidence)
        const TrendIcon = (delta ?? 0) > 0 ? TrendingUp : TrendingDown

        return (
            <li
                key={focus_key}
                className='grid gap-x-4 gap-y-1 px-3 py-2 text-xs leading-4 tabular-nums sm:grid-cols-[minmax(8rem,1fr)_1fr_1fr_8rem]'>
                <span className='font-medium break-keep'>{getWeaknessLabel(focus_key)}</span>
                <span className='flex flex-col'>
                    <span className='text-2xs text-muted-foreground'>{t('training.beforeAfter.before')}</span>
                    <span>{formatAiWeaknessValue(focus_key, unit, before.value)}</span>
                    <span className='text-2xs text-muted-foreground'>
                        {t('training.beforeAfter.sample', { notes: formatCount(before.notes), charts: formatCount(before.charts) })}
                    </span>
                </span>
                <span className='flex flex-col'>
                    <span className='text-2xs text-muted-foreground'>{t('training.beforeAfter.after')}</span>
                    {after === null ? (
                        <span className='text-2xs break-keep text-muted-foreground'>{t('training.beforeAfter.afterMissing')}</span>
                    ) : (
                        <>
                            <span>{formatAiWeaknessValue(focus_key, unit, after.value)}</span>
                            <span className='text-2xs text-muted-foreground'>
                                {t('training.beforeAfter.afterSample', {
                                    plays: formatCount(after.plays),
                                    notes: formatCount(after.notes),
                                    charts: formatCount(after.charts),
                                })}
                            </span>
                        </>
                    )}
                </span>
                <span className='flex flex-wrap items-center gap-1 sm:flex-col sm:items-end'>
                    {delta === null ? null : (
                        <span className='flex items-center gap-1 font-medium'>
                            {delta === 0 ? null : <TrendIcon aria-hidden='true' className='size-3' />}
                            {t('training.beforeAfter.delta', { delta: formatAiWeaknessDelta(focus_key, unit, delta) })}
                        </span>
                    )}
                    {evidence === undefined ? null : <Badge variant='outline'>{t(`evidence.${evidence}`)}</Badge>}
                </span>
            </li>
        )
    }

    return (
        <div className='flex flex-col gap-2'>
            <ul aria-label={t('training.beforeAfter.listLabel')} className='flex flex-col divide-y divide-border border border-border'>
                {items.map(renderItem)}
            </ul>
            <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t('training.beforeAfter.hint')}</p>
        </div>
    )
}
