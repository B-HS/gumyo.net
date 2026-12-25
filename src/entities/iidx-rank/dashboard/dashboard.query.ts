'use client'

import { useQuery } from '@tanstack/react-query'
import { catalogQueryOptions } from '@entities/iidx-rank/catalog/catalog.query-options'
import { useChecker } from '@entities/iidx-rank/checker/checker.query'

export const useDashboardCatalog = () => useQuery(catalogQueryOptions())

/** Charts and records of one user. `data` stays while a refetch fails, and `isError` tells that a query has nothing to show. */
export const useDashboardRecords = (userId: string) => {
    const catalogQuery = useDashboardCatalog()
    const checkerQuery = useChecker(userId, true)
    const charts = catalogQuery.data?.charts
    const records = checkerQuery.data?.records
    const isCatalogFailed = !catalogQuery.data && catalogQuery.isError
    const isCheckerFailed = !checkerQuery.data && checkerQuery.isError

    return {
        data: charts && records ? { charts, records } : undefined,
        isError: isCatalogFailed || isCheckerFailed,
        isRetrying: (isCatalogFailed && catalogQuery.isFetching) || (isCheckerFailed && checkerQuery.isFetching),
        retry: () => Promise.all([isCatalogFailed && catalogQuery.refetch(), isCheckerFailed && checkerQuery.refetch()]),
    }
}
