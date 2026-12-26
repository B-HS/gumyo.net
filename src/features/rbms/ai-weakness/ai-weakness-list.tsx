'use client'

import { TrendingDown, TrendingUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AiWeakness } from '@entities/rbms/ai-profile/ai-profile.schema'
import { AiSampleBadge } from '@features/rbms/ai-weakness/ai-sample-badge'
import { Link } from '@shared/i18n/navigation'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { formatAiWeaknessDelta, formatAiWeaknessValue } from '@shared/rbms/lib/ai-weakness-key'
import { formatCount } from '@shared/ui/format-count'
import { RowList, type RowListProps } from '@shared/ui/row-list'

export type AiWeaknessListProps = Pick<RowListProps, 'hasClosingLine'> & {
    label: string
    items: readonly AiWeakness[]
    getFolderHref?: (key: string) => string
    getTrainingHref?: (key: string) => string
}

/** Weaknesses or strengths of the profile. A link to a practice folder or a training chart is shown only for a key that can make one. */
export const AiWeaknessList: FC<AiWeaknessListProps> = ({ label, items, getFolderHref, getTrainingHref, hasClosingLine = false }) => {
    const t = useTranslations('pages.ai.profile')
    const getWeaknessLabel = useAiWeaknessLabel()

    return (
        <RowList label={label} hasClosingLine={hasClosingLine}>
            {items.map(({ key, unit, value, evidence, sample_level, notes, charts, plays, trend_delta, selectable_for_folder, training_kinds }) => {
                const name = getWeaknessLabel(key)
                const TrendIcon = (trend_delta ?? 0) > 0 ? TrendingUp : TrendingDown

                return (
                    <li
                        key={key}
                        className='flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-3.5 py-1.5 text-2xs leading-4 text-muted-foreground tabular-nums'>
                        <span className='min-w-32 text-xs font-medium break-keep text-foreground'>{name}</span>
                        <span className='text-xs text-foreground'>{formatAiWeaknessValue(key, unit, value)}</span>
                        <AiSampleBadge evidence={evidence} sampleLevel={sample_level} />
                        <span>{t('itemSample', { notes: formatCount(notes), charts: formatCount(charts), plays: formatCount(plays) })}</span>
                        {trend_delta === null || trend_delta === 0 ? null : (
                            <span className='flex items-center gap-1'>
                                <TrendIcon aria-hidden='true' className='size-3' />
                                {t('trend', { delta: formatAiWeaknessDelta(key, unit, trend_delta) })}
                            </span>
                        )}
                        <span className='ms-auto flex items-center gap-1'>
                            {getFolderHref && selectable_for_folder ? (
                                <Button asChild variant='outline' size='xs'>
                                    <Link href={getFolderHref(key)} aria-label={t('folderLinkLabel', { name })}>
                                        {t('folderLink')}
                                    </Link>
                                </Button>
                            ) : null}
                            {getTrainingHref && training_kinds.length > 0 ? (
                                <Button asChild variant='outline' size='xs'>
                                    <Link href={getTrainingHref(key)} aria-label={t('trainingLinkLabel', { name })}>
                                        {t('trainingLink')}
                                    </Link>
                                </Button>
                            ) : null}
                        </span>
                    </li>
                )
            })}
        </RowList>
    )
}
