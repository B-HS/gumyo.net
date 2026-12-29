import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import type { ChartProps } from '@features/memo/chart/chart-drawing.type'
import { RowTable } from '@shared/ui/row-table'

type ChartTableProps = ChartProps & { groupName: string; valueName: string }

/** The same numbers as a table, for those who would rather read them. */
export const ChartTable: FC<ChartTableProps> = ({ drawing: { label, groups, series, lines }, groupName, valueName, onGroupOpen }) => {
    const t = useTranslations('memo.chart')
    const hasSeries = series.length > 1
    const numberClass = 'text-end font-mono tabular-nums'

    return (
        <RowTable aria-label={label} className='text-xs'>
            <TableHeader>
                <TableRow>
                    <TableHead>{groupName}</TableHead>
                    {hasSeries
                        ? series.map(({ id, name }) => (
                              <TableHead key={id} className='text-end'>
                                  {name}
                              </TableHead>
                          ))
                        : null}
                    <TableHead className='text-end'>{hasSeries ? t('whole') : valueName}</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {groups.map(({ group, name, text, texts }) => (
                    <TableRow key={group.id}>
                        <TableCell>
                            <button
                                type='button'
                                onClick={() => onGroupOpen(group.id)}
                                className='block max-w-60 truncate leading-normal font-medium outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring'>
                                {name}
                            </button>
                        </TableCell>
                        {hasSeries
                            ? series.map(({ id }, index) => (
                                  <TableCell key={id} className={cn(numberClass, !group.parts[index]?.value && 'text-muted-foreground')}>
                                      {texts[index]}
                                  </TableCell>
                              ))
                            : null}
                        <TableCell className={cn(numberClass, 'font-medium', !group.value && 'text-muted-foreground')}>{text}</TableCell>
                    </TableRow>
                ))}
                {lines.map(({ text }, index) => (
                    <TableRow key={index}>
                        <TableCell colSpan={hasSeries ? series.length + 2 : 2} className='text-muted-foreground'>
                            {text}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </RowTable>
    )
}
