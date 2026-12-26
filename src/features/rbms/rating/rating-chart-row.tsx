import type { FC } from 'react'
import type { RatingBest } from '@entities/rbms/player/player.schema'
import { LampRow } from '@features/rbms/lamp/lamp-row'
import { DjRankText } from '@features/rbms/score/dj-rank-text'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { lampLabel } from '@shared/rbms/constants/clear-lamp'
import { getChartPath } from '@shared/rbms/constants/route'
import { formatPercent, getMaxExScore } from '@shared/rbms/lib/format'

export type RatingChartRowProps = {
    md5: string
    level: string
    title: string
    artist: string
    best: RatingBest | null
    emptyLabel: string
    points: string
    detail: string
}

const NO_PLAY_LAMP = 'NoPlay'

/** One chart of the rating in a `RowList`: its level, the best record and what it adds. Phones hide the record but still read it out. */
export const RatingChartRow: FC<RatingChartRowProps> = ({ md5, level, title, artist, best, emptyLabel, points, detail }) => (
    <LampRow
        href={getChartPath(md5)}
        title={title}
        description={artist}
        lamp={best?.clear ?? NO_PLAY_LAMP}
        assistGrade={best?.assist_grade}
        leading={<span className='w-10 text-2xs leading-normal text-muted-foreground tabular-nums'>{level}</span>}
        trailing={
            <div className='flex items-center gap-3'>
                <div className='flex flex-col items-end gap-0.5 max-sm:sr-only'>
                    <span className='flex items-center gap-1.5 text-xs leading-normal'>
                        {best?.scratch_auto ? <ScratchAutoBadge /> : null}
                        {best ? lampLabel(best.clear, best.assist_grade) : emptyLabel}
                    </span>
                    {best ? (
                        <span className='text-2xs leading-normal text-muted-foreground'>
                            <DjRankText exScore={best.ex_score} totalNotes={best.total_notes} /> ·{' '}
                            <span className='font-mono tabular-nums'>{formatPercent(best.ex_score, getMaxExScore(best.total_notes))}</span>
                        </span>
                    ) : null}
                </div>
                <div className='flex w-44 flex-col items-end gap-0.5 text-end break-keep sm:w-56'>
                    <span className='font-mono text-xs leading-normal font-semibold tabular-nums'>{points}</span>
                    <span className='text-2xs leading-normal text-muted-foreground tabular-nums'>{detail}</span>
                </div>
            </div>
        }
    />
)
