import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { typographyVariants } from '@sharpening/core/components/typography'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { LampStackBar, type LampStackBarProps } from '@features/rbms/lamp/lamp-stack-bar'
import { lampKey } from '@shared/rbms/constants/clear-lamp'
import { CountText } from '@shared/ui/count-text'
import { formatCount } from '@shared/ui/format-count'
import { PercentText } from '@shared/ui/percent-text'

export type LampDistributionProps = Pick<LampStackBarProps, 'lamps'> & {
    played: number
    total: number
    playedLabel?: string
    rateLabel?: string
}

/** How many charts were played, the bar of their lamps and the count of each lamp. */
export const LampDistribution: FC<LampDistributionProps> = ({ lamps, played, total, playedLabel, rateLabel }) => {
    const t = useTranslations('pages.lamp.distribution')

    return (
        <div data-slot='lamp-distribution' className='grid min-w-0 shrink-0 gap-2'>
            <dl className='flex min-w-0 items-end justify-between gap-3'>
                <div className='flex min-w-0 items-baseline gap-2'>
                    <dt className='shrink-0 text-2xs text-muted-foreground'>{playedLabel ?? t('played')}</dt>
                    <dd className='min-w-0 truncate leading-normal'>
                        <span className={typographyVariants({ variant: 'submetric' })}>{formatCount(played)}</span>
                        <span className='font-mono text-2xs text-muted-foreground tabular-nums'> / {formatCount(total)}</span>
                    </dd>
                </div>
                <div className='flex shrink-0 items-baseline gap-1.5'>
                    <dt className='text-2xs text-muted-foreground'>{rateLabel ?? t('rate')}</dt>
                    <dd>
                        <PercentText value={played} total={total} className='text-sm font-semibold' />
                    </dd>
                </div>
            </dl>
            <LampStackBar lamps={lamps} />
            <ul className='grid min-w-0 grid-cols-2 gap-x-4 gap-y-0.5 text-xs'>
                {lamps.map(({ lamp, assistGrade, count }) => (
                    <li key={lampKey(lamp, assistGrade)} className='flex min-w-0 items-center justify-between gap-2'>
                        <LampLabel lamp={lamp} assistGrade={assistGrade} />
                        <CountText value={count} />
                    </li>
                ))}
            </ul>
        </div>
    )
}
