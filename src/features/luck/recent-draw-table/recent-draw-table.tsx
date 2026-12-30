'use client'

import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { Draw } from '@entities/luck/draw'
import { getPrizeRank } from '@entities/luck/prize-rank'
import { EpisodeLink } from '@features/luck/episode-link/episode-link'
import type { NumberMode } from '@features/luck/number-selection/use-number-selection'
import { RecentDrawCell } from '@features/luck/recent-draw-table/recent-draw-cell'
import { LOTTO_NUMBERS, MY_NUMBER_COUNT } from '@shared/luck/constants/lotto'
import { formatPeople } from '@shared/luck/lib/format'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { Section } from '@shared/ui/section'

export type RecentDrawTableProps = {
    /** Newest first. The first draw is the one on the page. */
    draws: readonly Draw[]
    mode: NumberMode
    focusedNumber: number | null
    myNumbers: readonly number[]
    onSelect: (number: number) => void
}

const MODE_TEXT = {
    winning: { description: '빗금은 보너스 번호', lastColumn: '1등' },
    mine: { description: '테두리가 내 번호, 오른쪽이 등수', lastColumn: '결과' },
} as const

const FOCUS_CLASS = 'focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'
const HEAD_CELL_CLASS = 'h-7 border-b border-border p-0 font-normal'
const EPISODE_CELL_CLASS = 'sticky start-0 z-1 border-e border-b border-border bg-card p-0 font-normal'

export const RecentDrawTable: FC<RecentDrawTableProps> = ({ draws, mode, focusedNumber, myNumbers, onSelect }) => {
    const { description, lastColumn } = MODE_TEXT[mode]
    const isMineMode = mode === 'mine'
    const isMyNumbersFull = myNumbers.length === MY_NUMBER_COUNT
    const highlightedNumber = isMineMode ? null : focusedNumber

    const renderResult = (draw: Draw) => {
        if (!isMineMode) return formatPeople(draw.firstPrizeWinners)
        if (!isMyNumbersFull) return null

        const rank = getPrizeRank(draw, myNumbers)
        if (rank !== null) return <span className='font-semibold text-foreground'>{rank}등</span>
        return (
            <>
                <span aria-hidden>–</span>
                <span className='sr-only'>낙첨</span>
            </>
        )
    }

    return (
        <Section id='recent' title={`최근 ${draws.length}회`} description={description} isDescriptionKept>
            <ScrollFrame
                orientation='horizontal'
                role='region'
                aria-label='회차별 당첨번호 표'
                tabIndex={0}
                className='flex-1'
                viewportClassName={FOCUS_CLASS}>
                <table className='-mb-px w-full min-w-190 table-fixed border-separate border-spacing-0 text-center'>
                    <thead>
                        <tr>
                            <th scope='col' className={cn(HEAD_CELL_CLASS, EPISODE_CELL_CLASS, 'w-16 text-2xs text-muted-foreground')}>
                                회차
                            </th>
                            {LOTTO_NUMBERS.map((number) => (
                                <th
                                    key={number}
                                    scope='col'
                                    className={cn(HEAD_CELL_CLASS, 'border-e border-e-border/55', number === highlightedNumber && 'bg-muted')}>
                                    <button
                                        type='button'
                                        tabIndex={-1}
                                        aria-label={`${number}번 보기`}
                                        className={cn('block size-full font-mono text-[9px] hover:bg-muted', FOCUS_CLASS)}
                                        onClick={() => onSelect(number)}>
                                        {number}
                                    </button>
                                </th>
                            ))}
                            <th scope='col' className={cn(HEAD_CELL_CLASS, 'w-18 text-2xs text-muted-foreground')}>
                                {lastColumn}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {draws.map((draw, index) => {
                            const isCurrentDraw = index === 0

                            return (
                                <tr key={draw.episode} aria-current={isCurrentDraw ? 'true' : undefined}>
                                    <th scope='row' className={cn(EPISODE_CELL_CLASS, 'h-6')}>
                                        <EpisodeLink
                                            href={`/episode/${draw.episode}`}
                                            aria-label={`제 ${draw.episode}회`}
                                            className={cn(
                                                'flex size-full items-center justify-center font-mono text-xs',
                                                isCurrentDraw ? 'bg-foreground text-background' : 'hover:bg-muted',
                                                FOCUS_CLASS,
                                            )}>
                                            {draw.episode}
                                        </EpisodeLink>
                                    </th>
                                    {LOTTO_NUMBERS.map((number) => (
                                        <RecentDrawCell
                                            key={number}
                                            isWinning={draw.numbers.includes(number)}
                                            isBonus={draw.bonusNumber === number}
                                            isCurrentDraw={isCurrentDraw}
                                            isFocused={number === highlightedNumber}
                                            isMine={isMineMode && myNumbers.includes(number)}
                                        />
                                    ))}
                                    <td className='h-6 border-b border-border p-0 font-mono text-2xs text-muted-foreground'>{renderResult(draw)}</td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </ScrollFrame>
        </Section>
    )
}
