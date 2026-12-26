'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { notFound } from 'next/navigation'
import { type FC, useRef } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { readDisplayedDans } from '@entities/rbms/dan/dan.schema'
import { playerQueryOptions } from '@entities/rbms/player/player.query-options'
import type { PlayerRecentParams } from '@entities/rbms/player/player.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { DanBadgeList } from '@features/rbms/dan/dan-badge-list'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { isNotFoundError } from '@shared/rbms/query/fetch-query-or-not-found'
import { LoadingRegion } from '@shared/ui/loading-region'
import { PlayerRating } from '@widgets/rbms/player/player-rating'
import { PlayerRecent } from '@widgets/rbms/player/player-recent'
import { PlayerStats } from '@widgets/rbms/player/player-stats'

export type PlayerDetailProps = { playerId: string; recentParams: PlayerRecentParams }

export const PlayerDetail: FC<PlayerDetailProps> = ({ playerId, recentParams }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const { data: player, error, isFetching, refetch } = useQuery(playerQueryOptions(playerId))

    if (isNotFoundError(error)) notFound()

    if (!player)
        return (
            <PageFrame title={t('browse.player.detail.pageTitle')}>
                <div ref={contentRef} tabIndex={-1} className='flex min-w-0 grow flex-col outline-none'>
                    {error ? (
                        <RbmsLoadError
                            variant='page'
                            title={t('browse.player.detail.loadError')}
                            isRetrying={isFetching}
                            nextFocusRef={contentRef}
                            onRetry={refetch}
                        />
                    ) : (
                        <LoadingRegion label={t('pages.shared.loading')} className='border-b border-border bg-card p-3.5'>
                            <Skeleton className='h-20' />
                        </LoadingRegion>
                    )}
                </div>
            </PageFrame>
        )

    return (
        <PageFrame title={player.name} description={`@${player.id}`}>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 grow flex-col outline-none'>
                <div className='flex flex-col gap-1.5 border-b border-border bg-card px-3.5 py-3'>
                    <p className='text-lg leading-tight font-semibold tracking-tight wrap-anywhere text-foreground'>{player.name}</p>
                    <p className='font-mono text-2xs text-muted-foreground'>@{player.id}</p>
                    <DanBadgeList dans={readDisplayedDans(player.extra)} />
                    <p className='text-2xs text-muted-foreground'>
                        {t.rich('browse.player.detail.plays', {
                            total: player.total_plays,
                            value: (chunks) => <span className='font-mono font-medium text-foreground tabular-nums'>{chunks}</span>,
                        })}
                    </p>
                </div>
                <PlayerRating playerId={playerId} />
                <PlayerStats playerId={playerId} />
                <PlayerRecent playerId={playerId} params={recentParams} />
            </div>
        </PageFrame>
    )
}
