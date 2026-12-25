import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { RankLampSection } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { LampBar } from '@features/iidx-rank/dashboard-lamp/lamp-bar'
import { LampSwatch } from '@features/iidx-rank/lamp-swatch/lamp-swatch'
import { BAR_COUNT_ROW_MAX_HEIGHT_REM } from '@shared/iidx-rank/constants/dashboard'
import { formatCount } from '@shared/ui/format-count'
import { RatioText } from '@shared/ui/ratio-text'

export type RankLampListProps = { title: string; sections: readonly RankLampSection[]; className?: string }

export const RankLampList: FC<RankLampListProps> = ({ title, sections, className }) => {
    const titleId = useId()
    const t = useTranslations()
    const rows = sections.flatMap(({ rank, lamps, ...counts }) => (rank === null ? [] : [{ ...counts, rank, lamps: lamps.toReversed() }]))
    const playedTotal = rows.reduce((sum, { played }) => sum + played, 0)
    const chartTotal = rows.reduce((sum, { total }) => sum + total, 0)
    const legendLamps = rows[0]?.lamps ?? []

    return (
        <section aria-labelledby={titleId} className={cn('flex min-h-0 min-w-0 flex-1 flex-col gap-1', className)}>
            <div className='flex h-6 min-w-0 shrink-0 items-center justify-between gap-2'>
                <Typography asChild variant='micro' className='min-w-0 truncate'>
                    <h3 id={titleId}>{title}</h3>
                </Typography>
                <p className='shrink-0 text-2xs font-medium tabular-nums'>
                    {t('home.rankPlayedSummary', { played: formatCount(playedTotal), total: formatCount(chartTotal) })}
                </p>
            </div>
            <ol
                className='grid min-h-0 min-w-0 flex-1'
                style={{
                    gridTemplateRows: `repeat(${rows.length}, minmax(1rem, 1fr))`,
                    maxHeight: `${rows.length * BAR_COUNT_ROW_MAX_HEIGHT_REM}rem`,
                }}>
                {rows.map(({ rank, total, played, lamps }) => (
                    <li key={rank} className='flex min-w-0 items-center gap-1.5 text-2xs leading-none'>
                        <span className='w-7 shrink-0 truncate font-medium'>{rank}</span>
                        <LampBar lamps={lamps} className='h-1/2 max-h-3.5 min-h-2 flex-1' />
                        <RatioText value={played} total={total} className='min-w-16 text-end' />
                    </li>
                ))}
            </ol>
            <ul className='flex min-w-0 shrink-0 flex-wrap gap-x-2.5 gap-y-0.5 text-2xs text-muted-foreground'>
                {legendLamps.map(({ lamp }) => (
                    <li key={lamp} className='flex items-center gap-1'>
                        <LampSwatch lamp={lamp} className='size-2' />
                        {t(`lamp.${lamp}`)}
                    </li>
                ))}
            </ul>
        </section>
    )
}
