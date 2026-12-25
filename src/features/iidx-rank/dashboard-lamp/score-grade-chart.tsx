import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { ScoreGradeDistribution } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { toPercent } from '@shared/lib/math'
import { CountText } from '@shared/ui/count-text'

export type ScoreGradeChartProps = { distribution: ScoreGradeDistribution; className?: string }

export const ScoreGradeChart: FC<ScoreGradeChartProps> = ({ distribution, className }) => {
    const titleId = useId()
    const t = useTranslations('home')
    const maxCount = Math.max(...distribution.map(({ count }) => count), 0)

    return (
        <section aria-labelledby={titleId} className={cn('flex min-h-0 min-w-0 flex-col gap-1 overflow-hidden', className)}>
            <Typography asChild variant='micro' className='shrink-0'>
                <h3 id={titleId}>{t('scoreGradeTitle')}</h3>
            </Typography>
            <ol className='grid min-h-0 min-w-0 flex-1 gap-1' style={{ gridTemplateColumns: `repeat(${distribution.length}, minmax(0, 1fr))` }}>
                {distribution.map(({ grade, count }) => (
                    <li key={grade} className='flex min-h-0 min-w-0 flex-col items-center justify-end gap-0.5'>
                        <span aria-hidden='true' className='flex min-h-0 w-full flex-1 items-end bg-muted/50'>
                            <span className='block w-full bg-muted-foreground/70' style={{ height: `${toPercent(count, maxCount)}%` }} />
                        </span>
                        <CountText value={count} className='leading-none' />
                        <span className='text-2xs leading-none text-muted-foreground'>{grade}</span>
                    </li>
                ))}
            </ol>
        </section>
    )
}
