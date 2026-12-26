import type { FC } from 'react'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import { formatMoney, formatPeople } from '@shared/luck/lib/format'
import type { LottoResult } from '@entities/luck/lotto-result.schema'
import { RowTable } from '@shared/ui/row-table'
import { Section } from '@shared/ui/section'

export type PrizeTableProps = { result: LottoResult }

const TITLE = '등위별 당첨금'
const NUMBER_CELL_CLASS = 'text-end font-mono text-2xs'
const TOTAL_COLUMN_CLASS = 'max-sm:hidden'

export const PrizeTable: FC<PrizeTableProps> = ({ result }) => {
    const rows = [
        { rank: 1, condition: '6개 번호 일치', winners: result.rank1Winners, prize: result.rank1Prize, total: result.rank1TotalPrize },
        { rank: 2, condition: '5개 번호 + 보너스 일치', winners: result.rank2Winners, prize: result.rank2Prize, total: result.rank2TotalPrize },
        { rank: 3, condition: '5개 번호 일치', winners: result.rank3Winners, prize: result.rank3Prize, total: result.rank3TotalPrize },
        { rank: 4, condition: '4개 번호 일치', winners: result.rank4Winners, prize: result.rank4Prize, total: result.rank4TotalPrize },
        { rank: 5, condition: '3개 번호 일치', winners: result.rank5Winners, prize: result.rank5Prize, total: result.rank5TotalPrize },
    ]

    return (
        <Section
            title={TITLE}
            description={result.totalWinners === null ? undefined : `총 당첨자 ${formatPeople(result.totalWinners)}`}
            isDescriptionKept>
            <RowTable aria-label={TITLE} className='max-sm:[&_td]:px-2 max-sm:[&_th]:px-2 max-sm:[&_tr>:nth-last-child(2)]:pe-3.5'>
                <TableHeader>
                    <TableRow>
                        <TableHead scope='col'>등위</TableHead>
                        <TableHead scope='col'>조건</TableHead>
                        <TableHead scope='col' className='text-end'>
                            당첨자
                        </TableHead>
                        <TableHead scope='col' className='text-end'>
                            1인당
                        </TableHead>
                        <TableHead scope='col' className={cn('text-end', TOTAL_COLUMN_CLASS)}>
                            총액
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map(({ rank, condition, winners, prize, total }) => (
                        <TableRow key={rank}>
                            <TableCell className='font-semibold'>{rank}등</TableCell>
                            <TableCell className='text-muted-foreground'>{condition}</TableCell>
                            <TableCell className={NUMBER_CELL_CLASS}>{formatPeople(winners)}</TableCell>
                            <TableCell className={NUMBER_CELL_CLASS}>{formatMoney(prize)}</TableCell>
                            <TableCell className={cn(NUMBER_CELL_CLASS, 'text-muted-foreground', TOTAL_COLUMN_CLASS)}>{formatMoney(total)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </RowTable>
        </Section>
    )
}
