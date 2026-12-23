import type { FC } from 'react'
import { formatCount } from '@lib/format'
import { getWinningNumbers } from '@lib/number-frequency'
import type { LottoResult } from '@services/lotto-service'
import { EpisodeBar } from '@ui/episode-bar'
import { NumberFrequency } from '@ui/number-frequency'
import { PrizeTable } from '@ui/prize-table'
import { RecentResults } from '@ui/recent-results'
import { SalesInfo } from '@ui/sales-info'
import { Section } from '@ui/section'
import { WinningNumbers } from '@ui/winning-numbers'

const VISIBLE_RESULT_COUNT = 10

type ResultPageProps = { result: LottoResult; recentResults: LottoResult[]; latestEpisode: number }

export const ResultPage: FC<ResultPageProps> = ({ result, recentResults, latestEpisode }) => {
    const prizeRows = [
        { rank: 1, matchDesc: '6개 번호 일치', winners: result.rank1Winners, prize: result.rank1Prize, totalPrize: result.rank1TotalPrize },
        { rank: 2, matchDesc: '5개 번호 + 보너스 일치', winners: result.rank2Winners, prize: result.rank2Prize, totalPrize: result.rank2TotalPrize },
        { rank: 3, matchDesc: '5개 번호 일치', winners: result.rank3Winners, prize: result.rank3Prize, totalPrize: result.rank3TotalPrize },
        { rank: 4, matchDesc: '4개 번호 일치', winners: result.rank4Winners, prize: result.rank4Prize, totalPrize: result.rank4TotalPrize },
        { rank: 5, matchDesc: '3개 번호 일치', winners: result.rank5Winners, prize: result.rank5Prize, totalPrize: result.rank5TotalPrize },
    ]

    return (
        <>
            <EpisodeBar episode={result.episodeId} drawDate={result.drawDate} latestEpisode={latestEpisode} />
            <WinningNumbers numbers={getWinningNumbers(result)} bonusNumber={result.bonusNum} />
            <div className='grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
                <Section
                    title='당첨 현황'
                    note={result.totalWinners === null ? undefined : `총 당첨자 ${formatCount(result.totalWinners)}`}
                    className='lg:border-e'>
                    <PrizeTable rows={prizeRows} />
                </Section>
                <Section title='판매와 1등 유형'>
                    <SalesInfo totalSales={result.totalSales} winTypeCounts={[result.winType1, result.winType2, result.winType3]} />
                </Section>
                <Section id='recent' title='최근 회차' note={`제 ${result.episodeId}회까지`} className='lg:border-e'>
                    <RecentResults results={recentResults.slice(0, VISIBLE_RESULT_COUNT)} currentEpisode={result.episodeId} />
                </Section>
                <Section id='frequency' title='번호별 출현' note={`최근 ${recentResults.length}회, 보너스 제외`} className='overflow-hidden'>
                    <NumberFrequency results={recentResults} />
                </Section>
            </div>
        </>
    )
}
