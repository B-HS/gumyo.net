import type { FC } from 'react'
import { formatHundredMillion, formatPeople } from '@shared/luck/lib/format'
import type { LottoResult } from '@entities/luck/lotto-result.schema'
import { FactTiles } from '@shared/ui/fact-tiles'

export type DrawSummaryProps = { result: Pick<LottoResult, 'rank1Prize' | 'rank1Winners' | 'totalSales'> }

export const DrawSummary: FC<DrawSummaryProps> = ({ result: { rank1Prize, rank1Winners, totalSales } }) => (
    <FactTiles
        size='value'
        className='grid-cols-3 border-b max-sm:[&_dd]:text-sm'
        items={[
            { id: 'prize', label: '1등 1인당', value: formatHundredMillion(rank1Prize, 1), isMuted: rank1Prize === 0 },
            { id: 'winners', label: '1등 당첨자', value: formatPeople(rank1Winners), isMuted: rank1Winners === 0 },
            { id: 'sales', label: '총 판매금액', value: formatHundredMillion(totalSales, 0), isMuted: totalSales === 0 },
        ]}
    />
)
