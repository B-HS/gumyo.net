import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { tableSnapshotsQueryOptions } from '@entities/rbms/table-snapshot/table-snapshot.query-options'
import { tablesQueryOptions } from '@entities/rbms/table/table.query-options'
import { PageFrame } from '@features/app-shell/page-frame'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsCatalog } from '@shared/rbms/api/rbms-server-request'
import { TABLES_PATH } from '@shared/rbms/constants/route'
import { getSiteOrigin } from '@shared/server/site-origin'
import { TableCatalog } from '@widgets/rbms/table/table-catalog'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.tables')])

    return createPageMetadata('rbms', { locale, path: TABLES_PATH, title: t('title'), description: t('metaDescription') })
}

const TablesPage = async () => {
    await connection()
    const queryClient = getQueryClient()
    const [t, tables] = await Promise.all([
        getTranslations('pages.route.tables'),
        queryClient.fetchQuery(tableSnapshotsQueryOptions(fetchRbmsCatalog)),
        queryClient.prefetchQuery(tablesQueryOptions(fetchRbmsCatalog)),
    ])

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <HydrationBoundary state={dehydrate(queryClient)}>
                <TableCatalog tables={tables} origin={getSiteOrigin('rbms')} />
            </HydrationBoundary>
        </PageFrame>
    )
}

export default TablesPage
