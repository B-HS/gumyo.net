import type { FC } from 'react'
import { formatCount, formatMoney } from '@lib/format'

type PrizeRow = { rank: number; matchDesc: string; winners: number; prize: number; totalPrize: number }

type PrizeTableProps = { rows: PrizeRow[] }

export const PrizeTable: FC<PrizeTableProps> = ({ rows }) => (
    <div className='sp-table-wrap'>
        <table className='sp-table whitespace-nowrap [&_tbody_tr:last-child_td]:border-b-0'>
            <thead>
                <tr>
                    <th scope='col'>등위</th>
                    <th scope='col'>당첨 조건</th>
                    <th scope='col' className='text-end!'>
                        당첨자 수
                    </th>
                    <th scope='col' className='text-end!'>
                        1인당 당첨금
                    </th>
                    <th scope='col' className='text-end!'>
                        등위별 총 당첨금
                    </th>
                </tr>
            </thead>
            <tbody>
                {rows.map(({ rank, matchDesc, winners, prize, totalPrize }) => (
                    <tr key={rank}>
                        <td className='font-semibold'>{rank}등</td>
                        <td className='text-muted-foreground'>{matchDesc}</td>
                        <td className='text-end font-mono'>{formatCount(winners)}</td>
                        <td className='text-end font-mono'>{formatMoney(prize)}</td>
                        <td className='text-end font-mono text-muted-foreground'>{formatMoney(totalPrize)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
)
