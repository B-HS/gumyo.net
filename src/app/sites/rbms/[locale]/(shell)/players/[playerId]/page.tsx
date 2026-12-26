import { getLocale, getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { type FC, Suspense } from 'react'
import {
    playerQueryOptions,
    playerRatingQueryOptions,
    playerRecentQueryOptions,
    playerStatsQueryOptions,
} from '@entities/rbms/player/player.query-options'
import { PageLoading } from '@features/rbms/page-loading/page-loading'
import { parsePageParam } from '@shared/lib/pagination'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { getPlayerPath } from '@shared/rbms/constants/route'
import { fetchQueryOrNotFound } from '@shared/rbms/query/fetch-query-or-not-found'
import { HydratedQueries } from '@shared/rbms/query/hydrated-queries'
import { PlayerDetail } from '@widgets/rbms/player/player-detail'

type PlayerPageProps = PageProps<'/sites/rbms/[locale]/players/[playerId]'>

const FIRST_PAGE = 1
const RECENT_LIMIT = 20

export const generateMetadata = async ({ params }: Pick<PlayerPageProps, 'params'>) => {
    const [{ playerId }, locale, t] = await Promise.all([params, getLocale(), getTranslations('pages.route.player')])
    const player = await getQueryClient()
        .fetchQuery(playerQueryOptions(playerId, fetchRbmsRecords))
        .catch(() => null)
    if (player === null) return createPageMetadata('rbms', { locale, path: getPlayerPath(playerId), title: t('title'), robots: NO_INDEX_ROBOTS })

    return createPageMetadata('rbms', {
        locale,
        path: getPlayerPath(player.id),
        title: player.name,
        description: t('metaDescription', { name: player.name, id: player.id }),
    })
}

const PlayerPage: FC<PlayerPageProps> = async ({ params, searchParams }) => {
    await connection()
    const [{ playerId }, { page }, t] = await Promise.all([params, searchParams, getTranslations('pages.route.player')])
    const recentParams = { page: parsePageParam(page) ?? FIRST_PAGE, limit: RECENT_LIMIT }
    const queryClient = getQueryClient()

    const sectionReads = Promise.all([
        queryClient.prefetchQuery(playerStatsQueryOptions(playerId, fetchRbmsRecords)),
        queryClient.prefetchQuery(playerRatingQueryOptions(playerId, fetchRbmsRecords)),
        queryClient.prefetchQuery(playerRecentQueryOptions(playerId, recentParams, fetchRbmsRecords)),
    ])
    const player = await fetchQueryOrNotFound(queryClient, playerQueryOptions(playerId, fetchRbmsRecords))

    return (
        <Suspense fallback={<PageLoading title={player?.name ?? t('title')} description={player ? `@${player.id}` : undefined} />}>
            <HydratedQueries queryClient={queryClient} reads={sectionReads}>
                <PlayerDetail playerId={playerId} recentParams={recentParams} />
            </HydratedQueries>
        </Suspense>
    )
}

export default PlayerPage
