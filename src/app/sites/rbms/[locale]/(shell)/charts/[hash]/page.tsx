import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import type { FC } from 'react'
import { chartLeaderboardQueryOptions } from '@entities/rbms/chart/chart.query-options'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { getChartPath } from '@shared/rbms/constants/route'
import { formatChartTitle, formatHash } from '@shared/rbms/lib/format'
import { readIncludeScratchAutoParam } from '@shared/rbms/lib/scratch-auto-param'
import { fetchQueryOrNotFound } from '@shared/rbms/query/fetch-query-or-not-found'
import { ChartDetail } from '@widgets/rbms/charts/chart-detail'

type ChartPageProps = PageProps<'/sites/rbms/[locale]/charts/[hash]'>

const readAddress = async ({ params, searchParams }: ChartPageProps) => {
    await connection()
    const [{ hash }, values] = await Promise.all([params, searchParams])
    return { hash, leaderboardParams: { include_scratch_auto: readIncludeScratchAutoParam(values) } }
}

const createLeaderboardOptions = ({ hash, leaderboardParams }: Awaited<ReturnType<typeof readAddress>>) =>
    chartLeaderboardQueryOptions(hash, leaderboardParams, fetchRbmsRecords)

export const generateMetadata = async (props: ChartPageProps) => {
    const [address, locale, t, tShared] = await Promise.all([
        readAddress(props),
        getLocale(),
        getTranslations('pages.route.chart'),
        getTranslations('pages.shared'),
    ])
    const leaderboard = await getQueryClient()
        .fetchQuery(createLeaderboardOptions(address))
        .catch(() => null)
    const chart = leaderboard?.chart
    if (!chart)
        return createPageMetadata('rbms', {
            locale,
            path: getChartPath(address.hash),
            title: t('fallbackTitle', { hash: formatHash(address.hash) }),
            robots: NO_INDEX_ROBOTS,
        })

    const title = formatChartTitle(chart, tShared('untitled'))
    return createPageMetadata('rbms', {
        locale,
        path: getChartPath(chart.sha256),
        title,
        description: t('metaDescription', { subject: [title, chart.artist].filter(Boolean).join(' · ') }),
    })
}

const ChartPage: FC<ChartPageProps> = async (props) => {
    const address = await readAddress(props)
    const queryClient = getQueryClient()
    const leaderboard = await fetchQueryOrNotFound(queryClient, createLeaderboardOptions(address))
    if (leaderboard?.chart === null) notFound()

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <ChartDetail hash={address.hash} params={address.leaderboardParams} />
        </HydrationBoundary>
    )
}

export default ChartPage
