import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Card, CardContent, CardHeader } from '@sharpening/core/components/card'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { CHART_CARD_GRID_CLASS_NAME, CHART_EMPTY_CELL_LAYOUTS } from '@shared/iidx-rank/constants/checker'
import { CHART_CARD_BODY_CLASS_NAMES } from '@shared/iidx-rank/constants/display'
import { listEmptyCells } from '@shared/lib/list-empty-cells'

export type ChartRankSkeletonProps = {
    label: string
    standardCount: number
    personalCount: number
    versionDisplay: DisplayPreferencesInput['versionDisplay']
}

export const ChartRankSkeleton: FC<ChartRankSkeletonProps> = ({ label, standardCount, personalCount, versionDisplay }) => {
    const t = useTranslations('checker')
    const groups = [
        { id: 'standard', label: t('standardGroup'), count: standardCount },
        { id: 'personal', label: t('personalBadge'), count: personalCount },
    ].filter(({ count }) => count > 0)

    return (
        <section aria-label={label} className='min-w-0'>
            <Card aria-hidden='true' className='min-w-0 border-0'>
                <CardHeader className='checker-rank-header h-9 flex-row items-center justify-between bg-muted px-3.5 py-0'>
                    <Skeleton className='h-3.5 w-12 bg-foreground/10' />
                    <Skeleton className='h-3.5 w-20 bg-foreground/10' />
                </CardHeader>
                <CardContent className='min-w-0 p-0'>
                    {groups.map((group) => (
                        <div key={group.id} className='min-w-0 border-b border-border'>
                            <Typography asChild variant='micro' className='flex h-6 items-center gap-2 border-b border-border px-3.5'>
                                <div>
                                    {group.label}
                                    <span className='tabular-nums'>{group.count}</span>
                                </div>
                            </Typography>
                            <div className={CHART_CARD_GRID_CLASS_NAME}>
                                {Array.from({ length: group.count }, (_, index) => (
                                    <Card
                                        key={index}
                                        className={cn(
                                            'min-w-0 justify-between gap-1 border-0 py-1.5 pr-1.5 pl-2',
                                            CHART_CARD_BODY_CLASS_NAMES[versionDisplay],
                                        )}>
                                        <Skeleton className='h-3 w-4/5' />
                                        <Skeleton className='h-3 w-3/5' />
                                    </Card>
                                ))}
                                {listEmptyCells(group.count, CHART_EMPTY_CELL_LAYOUTS).map(({ id, className }) => (
                                    <div key={id} className={cn('min-w-0', className)}>
                                        <Card className={cn('border-0', CHART_CARD_BODY_CLASS_NAMES[versionDisplay])} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </section>
    )
}
