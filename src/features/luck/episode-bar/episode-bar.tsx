import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { EpisodeLink } from '@features/luck/episode-link/episode-link'
import { formatDrawDate } from '@shared/luck/lib/format'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { LinkPending } from '@shared/ui/link-pending'

export type EpisodeBarProps = { episode: number; drawDate: string; latestEpisode: number }

const FIRST_EPISODE = 1
const PENDING_CLASS = 'has-data-nav-pending:*:opacity-40'

export const EpisodeBar: FC<EpisodeBarProps> = ({ episode, drawDate, latestEpisode }) => {
    const isLatest = episode >= latestEpisode

    return (
        <nav aria-label='회차 이동' className='flex shrink-0 items-stretch'>
            <BarIconButton
                label='이전 회차'
                line='end'
                hasTooltip={false}
                href={`/episode/${episode - 1}`}
                linkComponent={EpisodeLink}
                disabled={episode <= FIRST_EPISODE}
                className={PENDING_CLASS}>
                <ArrowLeft aria-hidden='true' className='size-3.5' />
                <LinkPending />
            </BarIconButton>
            <div className='flex items-center gap-2 border-e border-border px-3 whitespace-nowrap'>
                <span className='text-xs font-semibold'>제 {episode}회</span>
                <span className='font-mono text-2xs text-muted-foreground tabular-nums max-sm:hidden'>{formatDrawDate(drawDate)}</span>
                {isLatest ? <Badge variant='signal'>최신</Badge> : null}
            </div>
            <BarIconButton
                label='다음 회차'
                line='end'
                hasTooltip={false}
                href={`/episode/${episode + 1}`}
                linkComponent={EpisodeLink}
                disabled={isLatest}
                className={PENDING_CLASS}>
                <ArrowRight aria-hidden='true' className='size-3.5' />
                <LinkPending />
            </BarIconButton>
        </nav>
    )
}
