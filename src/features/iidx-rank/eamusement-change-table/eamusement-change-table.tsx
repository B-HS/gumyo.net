import type { FC } from 'react'
import { ArrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import type { ImportChangeRow } from '@entities/iidx-rank/eamusement/eamusement-change-rows'
import { EMPTY_VALUE_PLACEHOLDER } from '@shared/iidx-rank/constants/eamusement-display'
import { formatChartTitle } from '@shared/iidx-rank/lib/chart-title'
import { formatCount } from '@shared/ui/format-count'
import { RowTable } from '@shared/ui/row-table'

type EamusementChangeTableProps = {
    rows: readonly ImportChangeRow[]
}

export const EamusementChangeTable: FC<EamusementChangeTableProps> = ({ rows }) => {
    const t = useTranslations()

    return (
        <div className='@container min-w-0'>
            <RowTable density='double' className='table-fixed @2xl:[--row-table-height:--spacing(9)]'>
                <TableHeader>
                    <TableRow>
                        <TableHead scope='col'>{t('import.columnTitle')}</TableHead>
                        <TableHead scope='col' className='hidden w-28 @2xl:table-cell'>
                            {t('import.columnDifficulty')}
                        </TableHead>
                        <TableHead scope='col' className='w-28 @2xl:w-44'>
                            {t('import.columnLamp')}
                        </TableHead>
                        <TableHead scope='col' className='hidden w-24 text-end @2xl:table-cell'>
                            {t('import.columnScoreGrade')}
                        </TableHead>
                        <TableHead scope='col' className='w-24 text-end'>
                            {t('import.columnExScore')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map((row) => {
                        const title = row.title === null || row.difficulty === null ? null : formatChartTitle(row.title, row.difficulty)
                        const difficultyLabel = row.difficulty ? t(`difficulty.${row.difficulty}`) : EMPTY_VALUE_PLACEHOLDER
                        const previousLampLabel = row.previousLamp ? t(`lamp.${row.previousLamp}`) : t('import.lampNone')
                        const lampLabel = t(`lamp.${row.lamp}`)
                        const scoreGradeLabel = row.scoreGrade ?? EMPTY_VALUE_PLACEHOLDER

                        return (
                            <TableRow key={row.chartId}>
                                <TableCell className='leading-4 whitespace-normal'>
                                    <span
                                        title={title ?? undefined}
                                        className={cn(
                                            'line-clamp-2 wrap-anywhere @2xl:line-clamp-1',
                                            title === null ? 'text-muted-foreground' : 'font-medium',
                                        )}>
                                        {title ?? t('import.unknownChart')}
                                    </span>
                                    <span className='block truncate text-2xs leading-4 text-muted-foreground @2xl:hidden'>
                                        <span className='sr-only'>{t('import.columnDifficulty')} </span>
                                        {difficultyLabel}
                                    </span>
                                </TableCell>
                                <TableCell className='hidden text-muted-foreground @2xl:table-cell'>{difficultyLabel}</TableCell>
                                <TableCell className='leading-4 whitespace-normal'>
                                    <span className='sr-only'>{t('import.lampChange', { previous: previousLampLabel, next: lampLabel })}</span>
                                    <span aria-hidden='true' className='flex min-w-0 flex-wrap items-center gap-x-1'>
                                        <span className='text-muted-foreground'>{previousLampLabel}</span>
                                        <span className='inline-flex items-center gap-1 font-medium whitespace-nowrap'>
                                            <ArrowRight className='size-3 shrink-0 text-muted-foreground' />
                                            {lampLabel}
                                        </span>
                                    </span>
                                </TableCell>
                                <TableCell className='hidden text-end @2xl:table-cell'>{scoreGradeLabel}</TableCell>
                                <TableCell className='text-end font-mono text-2xs leading-4'>
                                    <span className='block font-sans text-xs leading-4 @2xl:hidden'>
                                        <span className='sr-only'>{t('import.columnScoreGrade')} </span>
                                        {scoreGradeLabel}
                                    </span>
                                    {row.exScore === null ? EMPTY_VALUE_PLACEHOLDER : formatCount(row.exScore)}
                                </TableCell>
                            </TableRow>
                        )
                    })}
                </TableBody>
            </RowTable>
        </div>
    )
}
