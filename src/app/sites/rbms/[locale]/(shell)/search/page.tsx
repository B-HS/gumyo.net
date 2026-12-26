import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import type { FC } from 'react'
import { chartSearchQueryOptions } from '@entities/rbms/chart/chart.query-options'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { SEARCH_PATH } from '@shared/rbms/constants/route'
import { ChartSearch } from '@widgets/rbms/search/chart-search'
import { parseChartSearch } from '@widgets/rbms/search/chart-search-address'

type SearchPageProps = Pick<PageProps<'/sites/rbms/[locale]/search'>, 'searchParams'>

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.search')])

    return createPageMetadata('rbms', { locale, path: SEARCH_PATH, title: t('title'), description: t('metaDescription') })
}

const SearchPage: FC<SearchPageProps> = async ({ searchParams }) => {
    await connection()
    const params = parseChartSearch(await searchParams)
    const queryClient = getQueryClient()
    await queryClient.prefetchQuery(chartSearchQueryOptions(params, fetchRbmsRecords))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <ChartSearch params={params} />
        </HydrationBoundary>
    )
}

export default SearchPage
