import type { FC } from 'react'
import { formatCount, formatDate, formatMoney } from '@lib/format'
import { getWinningNumbers } from '@lib/number-frequency'
import type { LottoResult } from '@services/lotto-service'
import { NumberMarker } from '@ui/number-marker'

type RecentResultsProps = { results: LottoResult[]; currentEpisode: number }

export const RecentResults: FC<RecentResultsProps> = ({ results, currentEpisode }) => (
    <div className='sp-table-wrap'>
        <table className='sp-table whitespace-nowrap [&_tbody_tr:last-child_td]:border-b-0'>
            <thead>
                <tr>
                    <th scope='col'>회차</th>
                    <th scope='col'>추첨일</th>
                    <th scope='col'>당첨번호</th>
                    <th scope='col' className='text-end!'>
                        1등
                    </th>
                    <th scope='col' className='text-end!'>
                        1인당 당첨금
                    </th>
                </tr>
            </thead>
            <tbody>
                {results.map((result) => (
                    <tr key={result.episodeId} className='aria-[current]:bg-muted' aria-current={result.episodeId === currentEpisode || undefined}>
                        <td className='font-mono'>
                            <a
                                href={`/episode/${result.episodeId}`}
                                className='underline decoration-border underline-offset-4 hover:decoration-foreground'>
                                {result.episodeId}
                            </a>
                        </td>
                        <td className='font-mono text-muted-foreground'>{formatDate(result.drawDate)}</td>
                        <td>
                            <ul className='flex gap-1 font-mono'>
                                {getWinningNumbers(result).map((number) => (
                                    <li key={number} className='flex w-9 items-center gap-1'>
                                        <NumberMarker number={number} />
                                        {number}
                                    </li>
                                ))}
                            </ul>
                        </td>
                        <td className='text-end font-mono'>{formatCount(result.rank1Winners)}</td>
                        <td className='text-end font-mono'>{formatMoney(result.rank1Prize)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
)
