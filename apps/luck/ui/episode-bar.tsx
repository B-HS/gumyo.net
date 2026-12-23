import type { FC } from 'react'
import { formatDate } from '@lib/format'

const CELL_CLASS_NAME = 'sp-btn border-e border-border aria-disabled:pointer-events-none aria-disabled:opacity-40'

type EpisodeBarProps = { episode: number; drawDate: string; latestEpisode: number }

export const EpisodeBar: FC<EpisodeBarProps> = ({ episode, drawDate, latestEpisode }) => {
    const hasPrevious = episode > 1
    const hasNext = episode < latestEpisode

    return (
        <nav aria-label='회차 이동' className='flex h-sub-bar items-stretch overflow-x-auto overflow-y-hidden border-b border-border'>
            <a
                href={hasPrevious ? `/episode/${episode - 1}` : undefined}
                aria-disabled={!hasPrevious}
                className={CELL_CLASS_NAME}
                data-variant='ghost'
                data-size='bar'>
                ← 이전 회차
            </a>
            <div className='flex items-center gap-2 border-e border-border px-3 whitespace-nowrap'>
                <h1 className='text-xs font-semibold'>제 {episode}회</h1>
                <span className='font-mono text-muted-foreground tabular-nums'>{formatDate(drawDate)}</span>
                {!hasNext && <span className='sp-badge'>최신</span>}
            </div>
            <a
                href={hasNext ? `/episode/${episode + 1}` : undefined}
                aria-disabled={!hasNext}
                className={CELL_CLASS_NAME}
                data-variant='ghost'
                data-size='bar'>
                다음 회차 →
            </a>
        </nav>
    )
}
