import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getDjRank, getDjRankClassName } from '@shared/rbms/lib/dj-rank'
import { getMaxExScore } from '@shared/rbms/lib/format'

export type DjRankTextProps = { exScore: number; totalNotes: number; className?: string }

/** DJ rank of a score. A better one is written heavier. */
export const DjRankText: FC<DjRankTextProps> = ({ exScore, totalNotes, className }) => {
    const maxExScore = getMaxExScore(totalNotes)

    return (
        <span data-slot='dj-rank-text' className={cn(getDjRankClassName(exScore, maxExScore), className)}>
            {getDjRank(exScore, maxExScore)}
        </span>
    )
}
