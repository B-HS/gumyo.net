import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import type { LampSummary } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { LampBar } from '@features/iidx-rank/dashboard-lamp/lamp-bar'
import { LampSwatch } from '@features/iidx-rank/lamp-swatch/lamp-swatch'
import { CountText } from '@shared/ui/count-text'
import { formatCount } from '@shared/ui/format-count'
import { PercentText } from '@shared/ui/percent-text'

export type LampDistributionProps = { summary: LampSummary }

export const LampDistribution: FC<LampDistributionProps> = ({ summary }) => {
    const t = useTranslations()
    const lamps = summary.lamps.toReversed()

    return (
        <div className='grid min-w-0 shrink-0 gap-2'>
            <dl className='flex min-w-0 items-baseline justify-between gap-3 text-xs'>
                <div className='flex min-w-0 items-baseline gap-2'>
                    <dt className='min-w-0 truncate text-muted-foreground'>{t('home.playedCharts')}</dt>
                    <dd className='shrink-0 font-mono tabular-nums'>
                        <Typography asChild variant='submetric'>
                            <span>{formatCount(summary.played)}</span>
                        </Typography>
                        <span className='text-2xs text-muted-foreground'> / {formatCount(summary.total)}</span>
                    </dd>
                </div>
                <div className='flex shrink-0 items-baseline gap-1.5'>
                    <dt className='text-muted-foreground'>{t('home.playedRate')}</dt>
                    <dd>
                        <PercentText value={summary.played} total={summary.total} className='text-xs font-semibold' />
                    </dd>
                </div>
            </dl>
            <LampBar lamps={lamps} className='h-3' />
            <ul className='grid min-w-0 grid-cols-2 gap-x-4 gap-y-0.5 text-xs leading-4'>
                {lamps.map(({ lamp, count }) => (
                    <li key={lamp} className='flex min-w-0 items-center justify-between gap-2'>
                        <span className='flex min-w-0 items-center gap-1.5'>
                            <LampSwatch lamp={lamp} />
                            <span className='truncate'>{t(`lamp.${lamp}`)}</span>
                        </span>
                        <CountText value={count} />
                    </li>
                ))}
            </ul>
        </div>
    )
}
