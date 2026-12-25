import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { cookies } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { type FC, Suspense } from 'react'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import type { Catalog } from '@entities/iidx-rank/catalog/catalog.dto'
import { groupChartsByRank } from '@entities/iidx-rank/catalog/catalog-ranks'
import { catalogQueryOptions } from '@entities/iidx-rank/catalog/catalog.query-options'
import { getCatalogForShell } from '@entities/iidx-rank/catalog/catalog.server'
import { checkerQueryOptions } from '@entities/iidx-rank/checker/checker.query-options'
import { getChecker } from '@entities/iidx-rank/checker/checker.server'
import { parseAnonymousPreferences } from '@entities/iidx-rank/preferences/anonymous-preferences.dto'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { displayPreferencesQueryOptions } from '@entities/iidx-rank/preferences/preferences.query-options'
import { getDisplayPreferences } from '@entities/iidx-rank/preferences/preferences.server'
import { TableJsonLd } from '@features/iidx-rank/json-ld/table-json-ld'
import { toApiError } from '@shared/api/api-error'
import type { CheckerMode } from '@shared/iidx-rank/constants/checker'
import { DEFAULT_DISPLAY_PREFERENCES } from '@shared/iidx-rank/constants/display'
import { ANONYMOUS_PREFERENCES_COOKIE_NAME } from '@shared/iidx-rank/constants/site'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { CheckerLoading, type CheckerLoadingCatalog } from '@widgets/iidx-rank/checker-workspace/checker-loading'
import { CheckerWorkspace } from '@widgets/iidx-rank/checker-workspace/checker-workspace'

type CheckerAppearanceBoundaryProps = { catalog: Catalog; loadingCatalog: CheckerLoadingCatalog }

type CheckerDataBoundaryProps = {
    catalog: Catalog
    userId: string | null
    isAdmin: boolean
    preferences: DisplayPreferencesInput
    anonymousPreferences: DisplayPreferencesInput | null
}

const TABLE_PATHNAME = '/table'

const readForPage = async <Data,>(read: () => Promise<Data>) => {
    try {
        return await read()
    } catch (error) {
        unstable_rethrow(error)
        throw toApiError(error)
    }
}

const countRankCharts = (charts: Catalog['charts'], mode: CheckerMode) =>
    groupChartsByRank(charts, mode).map(({ rank, standardCharts, personalCharts }) => ({
        rank,
        standardCount: standardCharts.length,
        personalCount: personalCharts.length,
    }))

const CheckerDataBoundary: FC<CheckerDataBoundaryProps> = async ({ catalog, userId, isAdmin, preferences, anonymousPreferences }) => {
    const queryClient = getQueryClient()
    queryClient.setQueryData(catalogQueryOptions().queryKey, catalog)

    if (userId !== null) {
        const checker = await readForPage(() => getChecker(userId))
        queryClient.setQueryData(checkerQueryOptions(userId).queryKey, checker)
        queryClient.setQueryData(displayPreferencesQueryOptions(userId).queryKey, { userId, preferences })
    }

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <CheckerWorkspace
                initialUserId={userId}
                initialIsAdmin={isAdmin}
                initialPreferences={preferences}
                initialAnonymousPreferences={anonymousPreferences}
            />
        </HydrationBoundary>
    )
}

const CheckerAppearanceBoundary: FC<CheckerAppearanceBoundaryProps> = async ({ catalog, loadingCatalog }) => {
    const [session, cookieStore] = await Promise.all([getSession(), cookies()])
    const userId = session?.user.id ?? null
    const anonymousPreferences = parseAnonymousPreferences(cookieStore.get(ANONYMOUS_PREFERENCES_COOKIE_NAME)?.value)
    const preferences = userId
        ? (await readForPage(() => getDisplayPreferences(userId))).preferences
        : (anonymousPreferences ?? DEFAULT_DISPLAY_PREFERENCES)

    return (
        <Suspense fallback={<CheckerLoading catalog={loadingCatalog} versionDisplay={preferences.versionDisplay} />}>
            <CheckerDataBoundary
                catalog={catalog}
                userId={userId}
                isAdmin={isAdminRole(session?.user.role)}
                preferences={preferences}
                anonymousPreferences={anonymousPreferences}
            />
        </Suspense>
    )
}

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations()])

    return createPageMetadata('iidx-rank', {
        locale,
        path: TABLE_PATHNAME,
        title: t('navigation.checker'),
        description: t('checker.description'),
    })
}

const TablePage = async () => {
    const catalog = await readForPage(() => getCatalogForShell())
    const loadingCatalog = {
        chartCount: catalog.charts.length,
        sections: { normal: countRankCharts(catalog.charts, 'normal'), hard: countRankCharts(catalog.charts, 'hard') },
    }

    return (
        <>
            <TableJsonLd />
            <Suspense fallback={<CheckerLoading catalog={loadingCatalog} />}>
                <CheckerAppearanceBoundary catalog={catalog} loadingCatalog={loadingCatalog} />
            </Suspense>
        </>
    )
}

export default TablePage
