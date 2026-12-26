import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { AI_TRAINING_RANDOM_OFF, type AiTrainingPlay } from '@entities/rbms/ai-training/ai-training.schema'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { Link } from '@shared/i18n/navigation'
import { CLEAR_LAMPS } from '@shared/rbms/constants/clear-lamp'
import { getAiPlayPath } from '@shared/rbms/lib/ai-path'
import { formatCount } from '@shared/ui/format-count'

export type AiTrainingPlayListProps = { plays: readonly AiTrainingPlay[] }

export const AiTrainingPlayList: FC<AiTrainingPlayListProps> = ({ plays }) => {
    const t = useTranslations('pages.ai.training.plays')

    return (
        <ul aria-label={t('label')} className='flex flex-col divide-y divide-border border border-border'>
            {plays.map(({ score_id, played_at, clear, ex_ratio, ex_score, bp, random, sections }) => (
                <li key={score_id} className='flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 text-xs leading-4 tabular-nums'>
                    <EpochTime value={played_at} />
                    <LampLabel lamp={CLEAR_LAMPS[clear] ?? CLEAR_LAMPS[0]} />
                    <span>{ex_ratio === null ? t('noEx') : t('ex', { ratio: formatAiRatio(ex_ratio), score: formatCount(ex_score) })}</span>
                    <span>BP {formatCount(bp)}</span>
                    <span className={random === AI_TRAINING_RANDOM_OFF ? 'text-muted-foreground' : undefined}>{random.toUpperCase()}</span>
                    {sections === null ? <span className='text-muted-foreground'>{t('noSections')}</span> : null}
                    <Button asChild variant='ghost' size='xs' className='ms-auto'>
                        <Link href={getAiPlayPath(score_id)}>{t('coach')}</Link>
                    </Button>
                </li>
            ))}
        </ul>
    )
}
