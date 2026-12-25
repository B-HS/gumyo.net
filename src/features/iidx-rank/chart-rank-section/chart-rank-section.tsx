'use client'

import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Card, CardContent, CardHeader } from '@sharpening/core/components/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { Typography } from '@sharpening/core/components/typography'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import { ChartCardGrid, type ChartCardGridProps } from '@features/iidx-rank/chart-card-grid/chart-card-grid'

export type ChartRankSectionProps = Omit<ChartCardGridProps, 'charts'> & {
    rank: string
    standardCharts: Chart[]
    personalCharts: Chart[]
}

export const ChartRankSection: FC<ChartRankSectionProps> = ({ rank, label, standardCharts, personalCharts, ...gridProps }) => {
    const t = useTranslations('checker')
    const groups = [
        { id: 'standard', label: t('standardGroup'), charts: standardCharts },
        { id: 'personal', label: t('personalBadge'), charts: personalCharts },
    ].filter(({ charts }) => charts.length > 0)

    return (
        <Collapsible defaultOpen asChild>
            <section aria-label={label} className='min-w-0'>
                <Card className='min-w-0 border-0'>
                    <CardHeader className='checker-rank-header block h-9 bg-muted p-0'>
                        <h2 className='h-full'>
                            <CollapsibleTrigger
                                aria-label={t('toggleRankSection', { label })}
                                className='group flex h-full w-full items-center justify-between gap-2 px-3.5 text-left outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                                <span className='flex min-w-0 items-center gap-2 text-xs font-semibold'>
                                    <ChevronDown aria-hidden='true' className='size-3.5 shrink-0 group-data-[state=closed]:-rotate-90' />
                                    <span className='truncate'>{rank}</span>
                                </span>
                                <Badge variant='secondary'>{t('resultCount', { count: standardCharts.length + personalCharts.length })}</Badge>
                            </CollapsibleTrigger>
                        </h2>
                    </CardHeader>
                    <CollapsibleContent asChild>
                        <CardContent className='min-w-0 p-0'>
                            {groups.map((group) => (
                                <div key={group.id} className='min-w-0 border-b border-border'>
                                    <Typography asChild variant='micro' className='flex h-6 items-center gap-2 border-b border-border px-3.5'>
                                        <h3>
                                            {group.label}
                                            <span className='tabular-nums'>{group.charts.length}</span>
                                        </h3>
                                    </Typography>
                                    <ChartCardGrid {...gridProps} charts={group.charts} label={`${rank} ${group.label}`} />
                                </div>
                            ))}
                        </CardContent>
                    </CollapsibleContent>
                </Card>
            </section>
        </Collapsible>
    )
}
