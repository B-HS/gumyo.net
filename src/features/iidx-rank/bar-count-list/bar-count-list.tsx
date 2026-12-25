import { type FC, useId } from 'react'
import { Progress } from '@sharpening/core/components/progress'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { BAR_COUNT_ROW_MAX_HEIGHT_REM } from '@shared/iidx-rank/constants/dashboard'

export type BarCountListProps = {
    title: string
    summary?: string
    items: readonly { id: string; label: string; ratio: number; value: string; isMuted: boolean }[]
    labelClassName?: string
    className?: string
}

const FULL_RATIO = 1

export const BarCountList: FC<BarCountListProps> = ({ title, summary, items, labelClassName = 'w-7', className }) => {
    const titleId = useId()

    return (
        <section aria-labelledby={titleId} className={cn('flex min-h-0 min-w-0 flex-col gap-1', className)}>
            <div className='flex h-6 min-w-0 shrink-0 items-center justify-between gap-2'>
                <Typography asChild variant='micro' className='min-w-0 truncate'>
                    <h3 id={titleId}>{title}</h3>
                </Typography>
                {summary ? <p className='shrink-0 text-2xs font-medium tabular-nums'>{summary}</p> : null}
            </div>
            <ol
                className='grid min-h-0 min-w-0 flex-1'
                style={{
                    gridTemplateRows: `repeat(${items.length}, minmax(1rem, 1fr))`,
                    maxHeight: `${items.length * BAR_COUNT_ROW_MAX_HEIGHT_REM}rem`,
                }}>
                {items.map(({ id, label, ratio, value, isMuted }) => (
                    <li key={id} className='flex min-w-0 items-center gap-1.5 text-2xs leading-none'>
                        <span className={cn('shrink-0 truncate font-medium', labelClassName)}>{label}</span>
                        <Progress aria-hidden='true' value={ratio} max={FULL_RATIO} className='h-2/5 max-h-3 min-h-1.5 min-w-0 flex-1' />
                        <span className={cn('min-w-12 shrink-0 text-end font-mono tabular-nums', isMuted && 'text-muted-foreground')}>{value}</span>
                    </li>
                ))}
            </ol>
        </section>
    )
}
