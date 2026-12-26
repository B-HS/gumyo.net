import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { toDraw } from '@entities/luck/draw'
import { DrawSummary } from '@features/luck/draw-summary/draw-summary'
import { EpisodeBar } from '@features/luck/episode-bar/episode-bar'
import { PrizeTable } from '@features/luck/prize-table/prize-table'
import { WinTypeBreakdown } from '@features/luck/win-type-breakdown/win-type-breakdown'
import { formatDrawDate } from '@shared/luck/lib/format'
import type { LottoResult } from '@entities/luck/lotto-result.schema'
import { PageBar } from '@shared/ui/page-bar'
import { NumberBoard } from '@widgets/luck/result-page/number-board.client'
import { LuckHeader } from '@widgets/luck/site-header/site-header'

export type ResultPageProps = {
    result: LottoResult
    /** Newest first, starting with `result`. */
    recentResults: readonly LottoResult[]
    latestEpisode: number
}

export const ResultPage: FC<ResultPageProps> = ({ result, recentResults, latestEpisode }) => {
    const { episodeId, drawDate, rank1Winners, winType1, winType2, winType3 } = result
    const hasWinTypes = [winType1, winType2, winType3].some((count) => count !== null)

    return (
        <>
            <LuckHeader>
                <EpisodeBar episode={episodeId} drawDate={drawDate} latestEpisode={latestEpisode} />
            </LuckHeader>
            <main className='flex flex-1 flex-col'>
                <PageBar title={`제 ${episodeId}회 당첨번호`}>
                    <span className='ms-auto shrink-0 text-2xs text-muted-foreground tabular-nums'>{formatDrawDate(drawDate)} 추첨</span>
                </PageBar>
                <NumberBoard draw={toDraw(result)} draws={recentResults.map(toDraw)} summary={<DrawSummary result={result} />} />
                <div
                    className={cn(
                        'grid grid-cols-1 gap-px border-b border-border bg-border *:border-b-0',
                        hasWinTypes && 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]',
                    )}>
                    <PrizeTable result={result} />
                    <WinTypeBreakdown counts={{ automatic: winType1, manual: winType2, semiAutomatic: winType3, total: rank1Winners }} />
                </div>
            </main>
        </>
    )
}
