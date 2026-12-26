import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import type { FC } from 'react'
import { playerLeaderboardQueryOptions } from '@entities/rbms/leaderboard/leaderboard.query-options'
import { DEFAULT_PLAYER_SORT } from '@entities/rbms/leaderboard/leaderboard.schema'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { DEFAULT_INCLUDE_SCRATCH_AUTO } from '@shared/rbms/constants/scratch-auto'
import { createLeaderboardHref, parsePlayerLeaderboard } from '@widgets/rbms/leaderboards/leaderboard-address'
import { PlayerLeaderboard } from '@widgets/rbms/leaderboards/player-leaderboard'

type LeaderboardsPageProps = Pick<PageProps<'/sites/rbms/[locale]/leaderboards'>, 'searchParams'>

export const generateMetadata = async ({ searchParams }: LeaderboardsPageProps) => {
    const [values, locale, t] = await Promise.all([searchParams, getLocale(), getTranslations('pages.route.leaderboards')])
    const { page } = parsePlayerLeaderboard(values)

    return createPageMetadata('rbms', {
        locale,
        path: createLeaderboardHref({ sort: DEFAULT_PLAYER_SORT, page, include_scratch_auto: DEFAULT_INCLUDE_SCRATCH_AUTO }),
        title: t('title'),
        description: t('metaDescription'),
    })
}

const LeaderboardsPage: FC<LeaderboardsPageProps> = async ({ searchParams }) => {
    await connection()
    const params = parsePlayerLeaderboard(await searchParams)
    const queryClient = getQueryClient()
    await queryClient.prefetchQuery(playerLeaderboardQueryOptions(params, fetchRbmsRecords))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <PlayerLeaderboard params={params} />
        </HydrationBoundary>
    )
}

export default LeaderboardsPage
