import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiChartCandidate } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { useAiPatternTagLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { MISSING_VALUE } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'

type AiChartCandidateListProps<Candidate extends AiChartCandidate> = {
    label: string
    /** The mark of the difficulty table in front of the level. */
    symbol: string
    candidates: readonly Candidate[]
    renderExtra?: (candidate: Candidate) => ReactNode
}

const EX_RATE_DECIMALS = 2

/** Charts to play next with the best record of the player. */
export const AiChartCandidateList = <Candidate extends AiChartCandidate>({
    label,
    symbol,
    candidates,
    renderExtra,
}: AiChartCandidateListProps<Candidate>) => {
    const t = useTranslations('pages.shared')
    const getTagLabel = useAiPatternTagLabel()

    return (
        <ol aria-label={label} className='flex flex-col divide-y divide-border border border-border'>
            {candidates.map((candidate) => {
                const { md5, level, title, artist, lamp, assist_grade, ex_rate, bp, tags } = candidate
                const name = title || t('untitled')

                return (
                    <li key={md5} className='flex min-w-0 flex-col gap-1 px-3 py-2 text-2xs leading-4'>
                        <span className='flex min-w-0 items-center gap-2'>
                            <Badge variant='outline' className='tabular-nums'>
                                {symbol}
                                {level}
                            </Badge>
                            <span title={name} className='min-w-0 truncate text-xs leading-normal font-medium'>
                                {name}
                            </span>
                            <span title={artist} className='min-w-0 shrink-99 truncate leading-normal text-muted-foreground'>
                                {artist}
                            </span>
                        </span>
                        <span className='flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground tabular-nums'>
                            <LampLabel lamp={lamp} assistGrade={assist_grade} />
                            <span>EX {ex_rate === null ? MISSING_VALUE : `${ex_rate.toFixed(EX_RATE_DECIMALS)}%`}</span>
                            <span>BP {bp === null ? MISSING_VALUE : formatCount(bp)}</span>
                            {tags.map(({ tag, ratio }) => (
                                <span key={tag}>
                                    {getTagLabel(tag)} {formatAiRatio(ratio, 0)}
                                </span>
                            ))}
                        </span>
                        {renderExtra?.(candidate)}
                    </li>
                )
            })}
        </ol>
    )
}
